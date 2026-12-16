#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <ctype.h>
#include "sort.h"

#ifdef _WIN32
    #include <winsock2.h>
    #include <ws2tcpip.h>
    typedef SOCKET SocketHandle;
    #define INVALID_SOCK INVALID_SOCKET
    #define closeSocket closesocket
#else
    #include <unistd.h>
    #include <arpa/inet.h>
    #include <sys/socket.h>
    typedef int SocketHandle;
    #define INVALID_SOCK (-1)
    #define closeSocket close
#endif

#define DEFAULT_SERVER_PORT 8080
#define REQ_BUFFER_SIZE 65536
#define RESP_BUFFER_SIZE (2 * 1024 * 1024)

/* Send a complete HTTP response with CORS headers */
static void sendHttpResponse(SocketHandle client, int statusCode, const char *statusText, const char *jsonBody) {
    char header[512];
    int bodyLen = (int)strlen(jsonBody);
    int headerLen = snprintf(
        header,
        sizeof(header),
        "HTTP/1.1 %d %s\r\n"
        "Content-Type: application/json\r\n"
        "Content-Length: %d\r\n"
        "Access-Control-Allow-Origin: *\r\n"
        "Access-Control-Allow-Methods: GET, POST, OPTIONS\r\n"
        "Access-Control-Allow-Headers: Content-Type\r\n"
        "Connection: close\r\n"
        "\r\n",
        statusCode, statusText, bodyLen
    );

    send(client, header, headerLen, 0);
    if (bodyLen > 0) {
        int sent = 0;
        while (sent < bodyLen) {
            int n = send(client, jsonBody + sent, bodyLen - sent, 0);
            if (n <= 0) break;
            sent += n;
        }
    }
}

/* Extract a JSON string value by key, e.g. "algorithm": "bubble" */
static int extractJsonString(const char *json, const char *key, char *out, int maxLen) {
    char pattern[64];
    const char *pos, *start, *end;
    int len;

    snprintf(pattern, sizeof(pattern), "\"%s\"", key);
    pos = strstr(json, pattern);
    if (!pos) return 0;

    pos = strchr(pos + strlen(pattern), ':');
    if (!pos) return 0;
    pos++;

    while (*pos && isspace((unsigned char)*pos)) pos++;
    if (*pos != '"') return 0;
    start = pos + 1;

    end = strchr(start, '"');
    if (!end) return 0;

    len = (int)(end - start);
    if (len >= maxLen) len = maxLen - 1;
    memcpy(out, start, len);
    out[len] = '\0';
    return 1;
}

/* Extract an integer array from "numbers": [ ... ] */
static int extractJsonIntArray(const char *json, int arr[], int maxElements, int *outCount, char *errMsg, int errSize) {
    const char *pos = strstr(json, "\"numbers\"");
    const char *endBracket;
    int count = 0;

    if (!pos) {
        snprintf(errMsg, errSize, "Missing 'numbers' array in request.");
        return 0;
    }

    pos = strchr(pos, '[');
    if (!pos) {
        snprintf(errMsg, errSize, "Invalid 'numbers' format: expected '['.");
        return 0;
    }
    pos++;

    endBracket = strchr(pos, ']');
    if (!endBracket) {
        snprintf(errMsg, errSize, "Invalid 'numbers' format: missing ']'.");
        return 0;
    }

    while (pos < endBracket) {
        while (pos < endBracket && (isspace((unsigned char)*pos) || *pos == ',')) {
            pos++;
        }
        if (pos >= endBracket) break;

        if (*pos != '-' && *pos != '+' && !isdigit((unsigned char)*pos)) {
            snprintf(errMsg, errSize, "Invalid non-integer value in 'numbers' array.");
            return 0;
        }

        char *nextPtr = NULL;
        long val = strtol(pos, &nextPtr, 10);
        if (nextPtr == pos || nextPtr > endBracket) {
            snprintf(errMsg, errSize, "Failed to parse integer in 'numbers' array.");
            return 0;
        }

        if (val < -1000000 || val > 1000000) {
            snprintf(errMsg, errSize, "Numbers must be between -1000000 and 1000000.");
            return 0;
        }

        if (count >= maxElements) {
            snprintf(errMsg, errSize, "Maximum %d numbers allowed.", maxElements);
            return 0;
        }

        arr[count++] = (int)val;
        pos = nextPtr;
    }

    if (count == 0) {
        snprintf(errMsg, errSize, "Please provide at least one integer.");
        return 0;
    }

    *outCount = count;
    return 1;
}

/* Append an integer array as JSON [a,b,c] into buffer */
static int appendIntArray(char *buf, int offset, int maxBuf, const int arr[], int count) {
    int i;
    offset += snprintf(buf + offset, maxBuf - offset, "[");
    for (i = 0; i < count; i++) {
        offset += snprintf(buf + offset, maxBuf - offset, "%s%d", (i > 0 ? "," : ""), arr[i]);
    }
    offset += snprintf(buf + offset, maxBuf - offset, "]");
    return offset;
}

/* Build the JSON response from SortResult */
static void buildSortJsonResponse(
    char *buf,
    int maxBuf,
    const char *algorithm,
    const char *order,
    const SortResult *res
) {
    int offset = 0;
    int i;

    offset += snprintf(
        buf + offset,
        maxBuf - offset,
        "{\"engine\":\"C (GCC)\",\"algorithm\":\"%s\",\"order\":\"%s\","
        "\"comparisons\":%d,\"swaps\":%d,\"original\":",
        algorithm, order, res->comparisons, res->swaps
    );

    offset = appendIntArray(buf, offset, maxBuf, res->original, res->count);
    offset += snprintf(buf + offset, maxBuf - offset, ",\"sorted\":");
    offset = appendIntArray(buf, offset, maxBuf, res->sorted, res->count);

    offset += snprintf(buf + offset, maxBuf - offset, ",\"steps\":[");
    for (i = 0; i < res->stepCount && offset < maxBuf - 1024; i++) {
        const SortStep *s = &res->steps[i];
        offset += snprintf(
            buf + offset,
            maxBuf - offset,
            "%s{\"type\":\"%s\",\"indices\":[%d,%d],\"array\":",
            (i > 0 ? "," : ""),
            (s->type == STEP_SWAP ? "swap" : "compare"),
            s->indexA,
            s->indexB
        );
        offset = appendIntArray(buf, offset, maxBuf, s->snapshot, res->count);
        offset += snprintf(buf + offset, maxBuf - offset, "}");
    }
    snprintf(buf + offset, maxBuf - offset, "]}");
}

/* Read full HTTP request including body based on Content-Length */
static int readFullRequest(SocketHandle client, char *buffer, int maxLen) {
    int total = 0;
    int contentLength = 0;
    char *headerEnd = NULL;

    while (total < maxLen - 1) {
        int n = recv(client, buffer + total, maxLen - 1 - total, 0);
        if (n <= 0) break;
        total += n;
        buffer[total] = '\0';

        if (!headerEnd) {
            headerEnd = strstr(buffer, "\r\n\r\n");
            if (headerEnd) {
                const char *cl = strstr(buffer, "Content-Length:");
                if (!cl) cl = strstr(buffer, "content-length:");
                if (cl) {
                    contentLength = atoi(cl + 15);
                }
                int headerBytes = (int)((headerEnd + 4) - buffer);
                if (total - headerBytes >= contentLength) {
                    break;
                }
            }
        } else {
            int headerBytes = (int)((headerEnd + 4) - buffer);
            if (total - headerBytes >= contentLength) {
                break;
            }
        }
    }
    return total;
}

static void handleClient(SocketHandle client, char *respBuf) {
    char reqBuf[REQ_BUFFER_SIZE];
    int received = readFullRequest(client, reqBuf, sizeof(reqBuf));
    if (received <= 0) {
        closeSocket(client);
        return;
    }

    char method[16] = {0};
    char path[128] = {0};
    sscanf(reqBuf, "%15s %127s", method, path);

    /* Handle CORS preflight */
    if (strcmp(method, "OPTIONS") == 0) {
        sendHttpResponse(client, 200, "OK", "{}");
        closeSocket(client);
        return;
    }

    /* Health check endpoint */
    if (strcmp(method, "GET") == 0 && strcmp(path, "/api/health") == 0) {
        sendHttpResponse(client, 200, "OK", "{\"status\":\"connected\",\"backend\":\"C (GCC)\"}");
        closeSocket(client);
        return;
    }

    /* Sorting endpoint */
    if (strcmp(method, "POST") == 0 && strcmp(path, "/api/sort") == 0) {
        char *body = strstr(reqBuf, "\r\n\r\n");
        if (!body) {
            sendHttpResponse(client, 400, "Bad Request", "{\"error\":\"Empty request body.\"}");
            closeSocket(client);
            return;
        }
        body += 4;

        int numbers[MAX_ELEMENTS];
        int count = 0;
        char errMsg[256] = {0};
        char algorithm[32] = {0};
        char order[16] = {0};

        if (!extractJsonIntArray(body, numbers, MAX_ELEMENTS, &count, errMsg, sizeof(errMsg))) {
            snprintf(respBuf, RESP_BUFFER_SIZE, "{\"error\":\"%s\"}", errMsg);
            sendHttpResponse(client, 400, "Bad Request", respBuf);
            closeSocket(client);
            return;
        }

        if (!extractJsonString(body, "algorithm", algorithm, sizeof(algorithm))) {
            strcpy(algorithm, "bubble");
        }
        if (!extractJsonString(body, "order", order, sizeof(order))) {
            strcpy(order, "asc");
        }

        int ascending = 1;
        if (strcmp(order, "desc") == 0) {
            ascending = 0;
        } else if (strcmp(order, "asc") != 0) {
            sendHttpResponse(client, 400, "Bad Request", "{\"error\":\"Order must be 'asc' or 'desc'.\"}");
            closeSocket(client);
            return;
        }

        SortResult *result = (SortResult *)malloc(sizeof(SortResult));
        if (!result) {
            sendHttpResponse(client, 500, "Internal Server Error", "{\"error\":\"Memory allocation failed.\"}");
            closeSocket(client);
            return;
        }

        if (strcmp(algorithm, "bubble") == 0) {
            bubbleSort(numbers, count, ascending, result);
        } else if (strcmp(algorithm, "selection") == 0) {
            selectionSort(numbers, count, ascending, result);
        } else if (strcmp(algorithm, "insertion") == 0) {
            insertionSort(numbers, count, ascending, result);
        } else {
            free(result);
            sendHttpResponse(client, 400, "Bad Request", "{\"error\":\"Algorithm must be 'bubble', 'selection', or 'insertion'.\"}");
            closeSocket(client);
            return;
        }

        buildSortJsonResponse(respBuf, RESP_BUFFER_SIZE, algorithm, order, result);
        free(result);

        sendHttpResponse(client, 200, "OK", respBuf);
        closeSocket(client);
        return;
    }

    sendHttpResponse(client, 404, "Not Found", "{\"error\":\"Endpoint not found. Use POST /api/sort or GET /api/health.\"}");
    closeSocket(client);
}


int main(void) {
#ifdef _WIN32
    WSADATA wsaData;
    if (WSAStartup(MAKEWORD(2, 2), &wsaData) != 0) {
        fprintf(stderr, "Failed to initialize Winsock.\n");
        return 1;
    }
#endif

    int serverPort = DEFAULT_SERVER_PORT;
    char *portEnv = getenv("PORT");

    if (portEnv != NULL && portEnv[0] != '\0') {
        int requestedPort = atoi(portEnv);
        if (requestedPort >= 1 && requestedPort <= 65535) {
            serverPort = requestedPort;
        }
    }

    char *respBuf = (char *)malloc(RESP_BUFFER_SIZE);
    if (!respBuf) {
        fprintf(stderr, "Failed to allocate response buffer.\n");
        return 1;
    }

    SocketHandle serverSock = socket(AF_INET, SOCK_STREAM, 0);
    if (serverSock == INVALID_SOCK) {
        fprintf(stderr, "Failed to create socket.\n");
        free(respBuf);
        return 1;
    }

    int opt = 1;
    setsockopt(serverSock, SOL_SOCKET, SO_REUSEADDR,
               (const char *)&opt, sizeof(opt));

    struct sockaddr_in serverAddr;
    memset(&serverAddr, 0, sizeof(serverAddr));
    serverAddr.sin_family = AF_INET;
    serverAddr.sin_addr.s_addr = INADDR_ANY;
    serverAddr.sin_port = htons((unsigned short)serverPort);

    if (bind(serverSock, (struct sockaddr *)&serverAddr,
             sizeof(serverAddr)) < 0) {
        fprintf(stderr, "Failed to bind to port %d.\n", serverPort);
        closeSocket(serverSock);
        free(respBuf);
        return 1;
    }

    if (listen(serverSock, 16) < 0) {
        fprintf(stderr, "Failed to listen on port %d.\n", serverPort);
        closeSocket(serverSock);
        free(respBuf);
        return 1;
    }

    printf("==============================================\n");
    printf("  SORTIFY C Backend Server\n");
    printf("  Listening on port %d\n", serverPort);
    printf("  Endpoints:\n");
    printf("    GET  /api/health\n");
    printf("    POST /api/sort\n");
    printf("==============================================\n");
    fflush(stdout);

    while (1) {
        struct sockaddr_in clientAddr;
        socklen_t clientLen = sizeof(clientAddr);

        SocketHandle clientSock = accept(
            serverSock,
            (struct sockaddr *)&clientAddr,
            &clientLen
        );

        if (clientSock == INVALID_SOCK) {
            continue;
        }

        handleClient(clientSock, respBuf);
    }

    free(respBuf);
    closeSocket(serverSock);

#ifdef _WIN32
    WSACleanup();
#endif

    return 0;
}
