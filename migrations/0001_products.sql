CREATE TABLE products (
  position INTEGER PRIMARY KEY,
  image TEXT NOT NULL,
  alt TEXT NOT NULL,
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  contact TEXT NOT NULL CHECK (contact IN ('supply', 'waste')),
  link_text TEXT NOT NULL
);

INSERT INTO products (position, image, alt, title, description, contact, link_text) VALUES
  (1, 'surface.jpg', '차선이 그려진 도로 포장 단면 모형', '아스콘 · 순환아스콘', '도로 포장용 아스콘과 폐아스콘에서 얻은 순환골재를 섞어 만든 순환아스콘을 공급합니다.', 'supply', '아스콘 납품 문의'),
  (2, 'mix.jpg', 'AR 믹서트럭 모형', '레미콘', '건축물의 기초나 구조물에 쓰이는 콘크리트를 현장에서 요청한 규격에 맞춰 출하합니다.', 'supply', '레미콘 납품 문의'),
  (3, 'gravel.jpg', '골재를 실은 덤프트럭 모형', '골재', '건설 현장에서 쓰는 골재를 생산하고 공급합니다. 필요한 규격과 물량에 따라 운반 조건을 확인할 수 있습니다.', 'supply', '골재 납품 문의'),
  (4, 'plant.jpg', 'AR 플랜트와 골재 모형', '건설폐기물 중간처리', '공사 중에 나온 건설폐기물을 처리합니다. 반입할 수 있는 종류와 조건은 현장별로 문의해 주세요.', 'waste', '처리 가능 여부 문의');
