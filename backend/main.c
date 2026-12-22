#include "os.h"
int main(int argc, char **argv) {
    int port = argc > 1 ? atoi(argv[1]) : 8080;
    if (port < 1024 || port > 65535) {
        fprintf(stderr, "Expected a port from 1024 to 65535.\n");
        return 1;
    }
    if (!loadState()) {
        fprintf(stderr, "Could not read or create dsa-state.json. Check write access. Back up a "
                        "damaged file before moving it aside.\n");
        cleanup();
        return 1;
    }
    int result = serve(port);
    cleanup();
    return result;
}
