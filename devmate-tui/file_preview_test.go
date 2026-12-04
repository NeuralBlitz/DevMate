package main

import (
 "bytes"
 "os"
 "path/filepath"
 "testing"
)

func TestReadPreview(t *testing.T) {
 dir := t.TempDir()
 path := filepath.Join(dir, "literal name; data.txt")
 input := bytes.Repeat([]byte("a"), 1024*1024+10)
 if err := os.WriteFile(path, input, 0600); err != nil { t.Fatal(err) }
 data, truncated, err := readPreview(path)
 if err != nil || !truncated || len(data) != 1024*1024 { t.Fatalf("unexpected preview: %d %v %v", len(data), truncated, err) }
 if _, _, err := readPreview(dir); err == nil { t.Fatal("directory must not be previewed") }
}
