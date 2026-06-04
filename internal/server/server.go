// ABOUTME: HTTP server exposing the tree/file/raw API and serving the embedded frontend.
// ABOUTME: All file access is constrained to the requested root via resolveWithin.
package server

import (
	"encoding/json"
	"io/fs"
	"net/http"
	"path/filepath"
	"strconv"

	"mindmap/internal/fileinfo"
	"mindmap/internal/tree"
	"mindmap/web"
)

type Server struct {
	defaultRoot string
}

func New(defaultRoot string) *Server {
	if abs, err := filepath.Abs(defaultRoot); err == nil {
		defaultRoot = abs
	}
	return &Server{defaultRoot: defaultRoot}
}

func (s *Server) Handler() http.Handler {
	mux := http.NewServeMux()
	mux.HandleFunc("GET /api/config", s.handleConfig)
	mux.HandleFunc("GET /api/tree", s.handleTree)
	mux.HandleFunc("GET /api/file", s.handleFile)
	mux.HandleFunc("GET /api/raw", s.handleRaw)
	mux.Handle("GET /", s.staticHandler())
	return mux
}

func (s *Server) handleConfig(w http.ResponseWriter, _ *http.Request) {
	writeJSON(w, map[string]string{"defaultRoot": s.defaultRoot})
}

func (s *Server) handleTree(w http.ResponseWriter, r *http.Request) {
	root := r.URL.Query().Get("root")
	if root == "" {
		root = s.defaultRoot
	}
	opts := tree.FilterOptions{
		ShowHidden:  boolParam(r, "hidden"),
		ShowIgnored: boolParam(r, "ignored"),
	}
	node, err := tree.Walk(root, opts)
	if err != nil {
		http.Error(w, err.Error(), http.StatusBadRequest)
		return
	}
	writeJSON(w, node)
}

func (s *Server) handleFile(w http.ResponseWriter, r *http.Request) {
	path, ok := s.resolvedPath(w, r)
	if !ok {
		return
	}
	content, err := fileinfo.Read(path)
	if err != nil {
		http.Error(w, err.Error(), http.StatusInternalServerError)
		return
	}
	writeJSON(w, content)
}

func (s *Server) handleRaw(w http.ResponseWriter, r *http.Request) {
	path, ok := s.resolvedPath(w, r)
	if !ok {
		return
	}
	// Serve as a download with no content-type sniffing so a content-sniffable file
	// (html, svg, xml) inside the scanned tree cannot execute as a page in this origin.
	// Image previews use <img src>, which ignores Content-Disposition, so they still render.
	w.Header().Set("X-Content-Type-Options", "nosniff")
	w.Header().Set("Content-Disposition", "attachment; filename="+strconv.Quote(filepath.Base(path)))
	http.ServeFile(w, r, path)
}

func (s *Server) resolvedPath(w http.ResponseWriter, r *http.Request) (string, bool) {
	root := r.URL.Query().Get("root")
	if root == "" {
		root = s.defaultRoot
	}
	path := r.URL.Query().Get("path")
	if path == "" {
		http.Error(w, "missing path parameter", http.StatusBadRequest)
		return "", false
	}
	resolved, err := resolveWithin(root, path)
	if err != nil {
		http.Error(w, err.Error(), http.StatusForbidden)
		return "", false
	}
	return resolved, true
}

func (s *Server) staticHandler() http.Handler {
	sub, err := fs.Sub(web.DistFS, "dist")
	if err != nil {
		return http.NotFoundHandler()
	}
	return http.FileServerFS(sub)
}

func boolParam(r *http.Request, name string) bool {
	b, _ := strconv.ParseBool(r.URL.Query().Get(name))
	return b
}

func writeJSON(w http.ResponseWriter, v any) {
	w.Header().Set("Content-Type", "application/json")
	_ = json.NewEncoder(w).Encode(v)
}
