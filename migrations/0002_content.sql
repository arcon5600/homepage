CREATE TABLE materials (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  product INTEGER NOT NULL REFERENCES products(position),
  kind TEXT NOT NULL CHECK(kind IN ('현장 사진','규격서','인증서','시험성적서','납품 사례')),
  title TEXT NOT NULL,
  mime TEXT,
  data BLOB,
  CHECK ((kind = '납품 사례' AND data IS NULL) OR length(data) BETWEEN 1 AND 1048576)
);

CREATE TABLE inquiries (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  product INTEGER NOT NULL REFERENCES products(position),
  phone TEXT NOT NULL,
  message TEXT NOT NULL,
  created TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  handled INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX inquiries_created ON inquiries(created);
