#ifdef _WIN32
#include <windows.h>
#include <winsock2.h>
typedef SOCKET Socket;
#else
#include <netinet/in.h>
#include <signal.h>
#include <sys/socket.h>
#include <sys/time.h>
#include <unistd.h>
typedef int Socket;
#define closesocket close
#define INVALID_SOCKET (-1)
#endif
#include "os.h"
#define CAP 65536
static void sendAll(Socket s, const char *bytes, int len) {
    while (len > 0) {
        int n = send(s, bytes, len, 0);
        if (n <= 0)
            break;
        bytes += n;
        len -= n;
    }
}
static void header(Socket s, int status, const char *type, int length, const char *cache) {
    char h[600];
    snprintf(
        h, sizeof h,
        "HTTP/1.1 %d %s\r\nContent-Type: %s\r\nContent-Length: %d\r\nX-Content-Type-Options: "
        "nosniff\r\nContent-Security-Policy: default-src 'self'; img-src 'self' data: blob:; media-src 'self' blob:; "
        "style-src 'self' 'unsafe-inline'; frame-ancestors 'none'; base-uri "
        "'none'\r\nCache-Control: %s\r\nConnection: close\r\n\r\n",
        status, status == 200 ? "OK" : "Error", type, length, cache);
    sendAll(s, h, strlen(h));
}
static void reply(Socket s, Json *j) {
    int status = j ? 200 : 400;
    if (!j) {
        j = obj();
        putstr(j, "error", failure[0] ? failure : "Invalid request.");
    }
    char *body = cJSON_PrintUnformatted(j);
    drop(j);
    if (body) {
        header(s, status, "application/json", strlen(body), "no-store");
        sendAll(s, body, strlen(body));
        cJSON_free(body);
    }
}
// Static assets come exclusively from this allowlist. Virtual paths never reach fopen.
static void asset(Socket s, const char *url) {
    const char *files[] = {"/index.html",
                           "/app.js",
                           "/inspector.js",
                           "/inspector.css",
                           "/apple.js",
                           "/style.css",
                           "/assets/bay.png",
                           "/assets/bay.jpg",
                           "/assets/big-sur.jpg",
                           "/assets/catalina.jpg",
                           "/assets/mojave.jpg",
                           "/assets/sequoia.jpg",
                           "/assets/tahoe.jpg",
                           "/assets/snow-leopard.jpg",
                           "/assets/lion.jpg",
                           "/assets/mountain-lion.jpg",
                           "/assets/mavericks.jpg",
                           "/assets/yosemite.jpg",
                           "/assets/el-capitan.jpg",
                           "/assets/sierra.jpg",
                           "/assets/high-sierra.jpg",
                           "/assets/wallpaper-previews-classic.jpg",
                           "/assets/monterey.jpg",
                           "/assets/ventura.jpg",
                           "/assets/sonoma.jpg",
                           "/assets/profile.jpg",
                           "/assets/icons.svg",
                           "/assets/inter.woff2",
                           "/assets/logo.svg",
                           "/assets/source.json",
                           "/icons.js",
                           "/apps.js",
                           NULL};
    if (eq(url, "/"))
        url = files[0];
    int i = 0;
    while (files[i] && !eq(url, files[i]))
        i++;
    char path[150];
    snprintf(path, sizeof path, "frontend%s", url);
    FILE *f = files[i] ? fopen(path, "rb") : NULL;
    if (!f) {
        header(s, 404, "text/plain", 0, "no-store");
        return;
    }
    const char *ext = strrchr(url, '.');
    const char *type = eq(ext, ".html")    ? "text/html; charset=utf-8"
                       : eq(ext, ".js")    ? "text/javascript; charset=utf-8"
                       : eq(ext, ".css")   ? "text/css"
                       : eq(ext, ".svg")   ? "image/svg+xml"
                       : eq(ext, ".jpg")   ? "image/jpeg"
                       : eq(ext, ".png")   ? "image/png"
                       : eq(ext, ".woff2") ? "font/woff2"
                                           : "application/json";
    fseek(f, 0, SEEK_END);
    int len = ftell(f);
    rewind(f);
    header(s, 200, type, len, eq(ext, ".jpg") ? "public, max-age=3600" : "no-store");
    char buf[16384];
    int n;
    while ((n = fread(buf, 1, sizeof buf, f)) > 0)
        sendAll(s, buf, n);
    fclose(f);
}
static void handle(Socket s, int port) {
    static char raw[CAP + 1];
    int size = 0;
    char *body = NULL;
    failure[0] = 0;
    while (size < 8192) {
        int n = recv(s, raw + size, CAP - size, 0);
        if (n <= 0)
            return;
        size += n;
        raw[size] = 0;
        body = strstr(raw, "\r\n\r\n");
        if (body)
            break;
    }
    if (!body || body - raw > 8192) {
        reply(s, NULL);
        return;
    }
    *body = 0;
    body += 4;
    const char *publicHost = getenv("RENDER_EXTERNAL_HOSTNAME");
    const char *publicOrigin = getenv("RENDER_EXTERNAL_URL");
    char method[10], url[130], a[40], b[40], oa[60], ob[60];
    snprintf(a, sizeof a, "127.0.0.1:%d", port);
    snprintf(b, sizeof b, "localhost:%d", port);
    snprintf(oa, sizeof oa, "http://%s", a);
    snprintf(ob, sizeof ob, "http://%s", b);
    if (sscanf(raw, "%9s %129s", method, url) != 2) {
        reply(s, NULL);
        return;
    }
    int length = -1, json = 0, host = 0;
    strtok(raw, "\r\n");
    char *line;
    while ((line = strtok(NULL, "\r\n"))) {
        char *v = strchr(line, ':');
        if (!v)
            continue;
        *v++ = 0;
        while (*v == ' ')
            v++;
        if (!strcasecmp(line, "Host"))
            host = eq(v, a) || eq(v, b) || (publicHost && eq(v, publicHost));
        if (!strcasecmp(line, "Origin") && !eq(v, oa) && !eq(v, ob) &&
            !(publicOrigin && eq(v, publicOrigin))) {
            reply(s, NULL);
            return;
        }
        if (!strcasecmp(line, "Content-Type"))
            json = !strcasecmp(v, "application/json");
        if (!strcasecmp(line, "Content-Length")) {
            char *end;
            long x = strtol(v, &end, 10);
            if (*end || x < 0 || x > CAP || length != -1) {
                reply(s, NULL);
                return;
            }
            length = x;
        }
    }
    if (!host) {
        reply(s, NULL);
        return;
    }
    if (eq(method, "GET")) {
        asset(s, url);
        return;
    }
    if (!eq(method, "POST") || strncmp(url, "/api/", 5) || !json || length <= 0 ||
        body - raw + length > CAP) {
        reply(s, NULL);
        return;
    }
    int needed = (int)(body - raw) + length;
    while (size < needed) {
        int n = recv(s, raw + size, needed - size, 0);
        if (n <= 0)
            return;
        size += n;
    }
    raw[needed] = 0;
    if ((int)strlen(body) != length || strstr(body, "\\u0000")) {
        reply(s, NULL);
        return;
    }
    Json *in = cJSON_ParseWithOpts(body, NULL, 1);
    if (!cJSON_IsObject(in)) {
        drop(in);
        reply(s, NULL);
        return;
    }
    Json *out = request(url + 5, in);
    if (!out && get(in, "source")) {out=obj(); putstr(out,"error",failure);}
    drop(in);
    reply(s, out);
}
int serve(int port) {
#ifdef _WIN32
    WSADATA ws;
    if (WSAStartup(MAKEWORD(2, 2), &ws))
        return 1;
#else
    signal(SIGPIPE, SIG_IGN);
#endif
    Socket server = socket(AF_INET, SOCK_STREAM, 0);
    struct sockaddr_in addr = {0};
    addr.sin_family = AF_INET;
    addr.sin_port = htons(port);
    addr.sin_addr.s_addr = htonl(getenv("RENDER_EXTERNAL_HOSTNAME")
                                   ? INADDR_ANY : INADDR_LOOPBACK);
#ifndef _WIN32
    int reuse = 1;
    setsockopt(server, SOL_SOCKET, SO_REUSEADDR, &reuse, sizeof reuse);
#endif
    if (server == INVALID_SOCKET || bind(server, (struct sockaddr *)&addr, sizeof addr) ||
        listen(server, 16)) {
        fprintf(
            stderr,
            "Cannot open localhost port %d. Close an earlier instance or choose another port.\n",
            port);
        return 1;
    }
    printf("DSA-OS running at http://127.0.0.1:%d/  |  Ctrl+C to stop\n", port);
    fflush(stdout);
    while (1) {
        Socket s = accept(server, NULL, NULL);
        if (s == INVALID_SOCKET)
            break;
#ifdef _WIN32
        DWORD timeout = 1800;
#else
        struct timeval timeout = {1, 800000};
#endif
        setsockopt(s, SOL_SOCKET, SO_RCVTIMEO, (const char *)&timeout, sizeof timeout);
        setsockopt(s, SOL_SOCKET, SO_SNDTIMEO, (const char *)&timeout, sizeof timeout);
        handle(s, port);
        closesocket(s);
    }
    closesocket(server);
#ifdef _WIN32
    WSACleanup();
#endif
    return 0;
}
