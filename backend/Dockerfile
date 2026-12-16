
FROM gcc:latest

WORKDIR /app

COPY server.c sort.c sort.h ./

RUN gcc -O2 -o sortify_server server.c sort.c

CMD ["./sortify_server"]
