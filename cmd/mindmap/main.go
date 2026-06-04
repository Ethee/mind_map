// ABOUTME: Entry point for the 3D mind map server; parses flags and serves the API + UI.
// ABOUTME: Point it at any folder with -root; the frontend renders it as a 3D radial tree.
package main

import (
	"flag"
	"log"
	"net/http"

	"mindmap/internal/server"
)

func main() {
	addr := flag.String("addr", "127.0.0.1:8080", "listen address")
	root := flag.String("root", ".", "default folder to visualize")
	flag.Parse()

	srv := server.New(*root)
	log.Printf("3D mind map: serving %q on http://%s", *root, *addr)
	if err := http.ListenAndServe(*addr, srv.Handler()); err != nil {
		log.Fatal(err)
	}
}
