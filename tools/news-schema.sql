CREATE TABLE IF NOT EXISTS news (
 id TEXT PRIMARY KEY, title TEXT NOT NULL, summary TEXT NOT NULL,
 body TEXT NOT NULL, status TEXT NOT NULL CHECK(status IN ('draft','published')),
 featured INTEGER NOT NULL, ends TEXT NOT NULL DEFAULT '',
 cover TEXT NOT NULL DEFAULT '', photo BLOB, buttons TEXT,
 version INTEGER NOT NULL DEFAULT 1, published_at TEXT
);
INSERT OR IGNORE INTO news(id,title,summary,body,status,featured,cover) VALUES
 ('synthetic-oil','น้ำมันเครื่องสังเคราะห์แท้จากเยอรมนี','รู้จักน้ำมันเครื่อง VOLTRONIC กลุ่ม PAO และ ESTER','เลือกดูผลิตภัณฑ์สำหรับเครื่องยนต์เบนซิน ดีเซล และมอเตอร์ไซค์ พร้อมรายละเอียดของน้ำมันแต่ละรุ่นได้ที่หน้าสินค้า','published',1,'/img/news-1.jpg'),
 ('engine-oil-series','Voltronic 5W-40, 0W-20 และ 5W-30','น้ำมันเครื่องสังเคราะห์แท้จากเยอรมนี','ดูรายละเอียดของแต่ละความหนืดได้ในหมวดน้ำมันเครื่อง','published',1,'/img/news-2.jpg'),
 ('dealer-network','ร่วมเป็นตัวแทนจำหน่าย VOLTRONIC','สนใจเป็นตัวแทนจำหน่าย ติดต่อสอบถามผ่าน LINE','ดูข้อมูลตัวแทนจำหน่ายและช่องทางสมัครผ่าน LINE ได้ที่หน้าตัวแทน','published',1,'/img/news-3.jpg');
