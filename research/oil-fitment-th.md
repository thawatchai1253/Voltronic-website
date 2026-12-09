# ข้อมูลสำหรับตัวกรองน้ำมันเครื่อง VOLTRONIC ประเทศไทย

## ดัชนีสำหรับรถที่มีเครื่องยนต์

ใช้ `thailand-engine-models.csv` สำหรับงานคัดรุ่นที่ต้องใช้น้ำมันเครื่อง มี 1,428 รายการจาก 25 ยี่ห้อ รวม 18 ยี่ห้อที่กำหนดและอีก 7 ยี่ห้อ รายการนี้คัดเบื้องต้นจากชื่อรุ่น ตระกูลเครื่องยนต์ และรหัสระบบขับเคลื่อนในดัชนีทะเบียน รวมไฮบริด ปลั๊กอินไฮบริด และรุ่นที่ใช้เครื่องยนต์ปั่นไฟ เช่น Nissan e-POWER ส่วนชื่อรุ่นที่ใช้ร่วมกับรถไฟฟ้าล้วนและรหัสที่ยังแยกระบบขับเคลื่อนไม่ได้ให้รอตรวจรุ่นย่อย จำนวนนี้นับตามชื่อรุ่นและประเภทรถ ยังไม่ได้ตรวจคู่มือรายคันครบทุกแถว สำหรับการแนะนำสูตรให้ใช้ตารางหลักฐานด้านล่าง [คำอธิบายระบบ e-POWER จาก Nissan Thailand](https://www.nissan.co.th/experience-nissan/brand/e-power.html)

## รายชื่อรถ

ไฟล์ `thailand-model-index.csv` มี 2,037 รายการสำหรับ 18 ยี่ห้อที่กำหนด และ 484 รายการสำหรับอีก 10 ยี่ห้อ หนึ่งรายการคือยี่ห้อ ชื่อรุ่นตามทะเบียน และประเภทรถที่จดทะเบียน ชื่อทางการตลาดเดียวกันอาจมีหลายการสะกด หลายรุ่นย่อย หรือหลายประเภท เช่น รถนั่งส่วนบุคคลและรถรับจ้าง ข้อมูลนี้ยังไม่ได้จำแนกปีผลิต เครื่องยนต์ หรือระบบขับเคลื่อน

ไฟล์ `thailand-registrations.csv` เก็บทั้ง 17,098 แถวจากชุดรายปี 2565–2568 และเดือนมกราคม 2569 ทุกยี่ห้อและทุกประเภทในชุดข้อมูล รวมจักรยานยนต์และรถใช้ในการเกษตร ช่อง period คือช่วงที่จดทะเบียนครั้งแรก ช่อง resource_id และ row_id ใช้ตรวจกลับที่ API ได้ด้วย datastore_search ไม่รวมชุดกุมภาพันธ์ 2569 เพราะ API ส่งกลับเพียง 6 แถว ไม่มีการนำข้อมูลเดือนมาบวกซ้ำกับยอดเต็มปี ทะเบียนตามกฎหมายว่าด้วยรถยนต์ชุดนี้มีขอบเขตจำกัดสำหรับรถบัสและรถบรรทุกตามกฎหมายว่าด้วยการขนส่งทางบก และไม่สามารถยืนยันรถเก่าทุกรุ่นที่ยังใช้งานในไทยได้ [กรมการขนส่งทางบกผ่าน data.go.th](https://data.go.th/dataset/stat_1_1_01_first_regis_vehicles_car)

ยี่ห้อเสริมใช้เกณฑ์ยอดจดทะเบียนครั้งแรกปี 2568 เฉพาะรถยนต์นั่งส่วนบุคคลไม่เกิน 7 คน หลังตัด 18 ยี่ห้อเดิมออก เรียงตามชื่อยี่ห้อที่ต้นทางบันทึก จึงคงชื่อ GWM, ORA และยี่ห้ออื่นในเครือไว้ตามต้นทาง ตัวเลขเป็นจำนวนคันในปีและประเภทนี้ การเลือกน้ำมันเครื่องต้องทราบระบบขับเคลื่อนรายรุ่น รถไฟฟ้าล้วนไม่ต้องเลือกน้ำมันเครื่องสำหรับเครื่องยนต์สันดาป

| ยี่ห้อ | คัน | ยี่ห้อ | คัน |
|---|---:|---|---:|
| BYD | 41,180 | Mazda | 7,718 |
| Ford | 18,764 | ORA | 6,775 |
| AION | 11,969 | Tesla | 4,949 |
| JAECOO | 8,985 | GWM | 4,871 |
| DEEPAL | 8,401 | Suzuki | 4,743 |

## น้ำมันที่ขายในเว็บ

ไฟล์ `voltronic-engine-oils.csv` มี 24 SKU รวมขนาดบรรจุ แบ่งเป็นหมวดน้ำมันเครื่อง 13, Street Series 6 และมอเตอร์ไซค์ 5 รายการ คอลัมน์มาตรฐานใน CSV มาจากเอกสารของโปรเจกต์ ช่องว่างหมายถึงไม่มีค่าในฟิลด์นั้น เอกสารในเว็บมี 8 สูตร รวม Touring NA ซึ่งไม่พบ SKU ตรงชื่อในแค็ตตาล็อกสินค้า การเทียบรหัสแพ็ก 4 ลิตรและชื่อสี C+ เป็นรายการให้ตรวจฉลาก ส่วน Street Series และน้ำมันมอเตอร์ไซค์ยังขาดเอกสารรายสูตรในชุดนี้

| สูตรที่พบในเอกสารไทยและแค็ตตาล็อกผู้ผลิต | ข้อมูลที่นำมาเทียบได้ |
|---|---|
| 0W20 RS-R | SAE 0W-20, API SP RC, ILSAC GF-6A ผู้ผลิตระบุ Volvo VCC RBS0-2AE ในหัวข้อ Performance Level |
| 5W30 GT | SAE 5W-30, API SP RC, ILSAC GF-6A ผู้ผลิตระบุ ACEA A5/B5-16 ในหัวข้อ Performance Level |
| 5W40 GT | SAE 5W-40, API SP ผู้ผลิตระบุ ACEA A3/B4-16 ในหัวข้อ Performance Level |

คำว่า Performance Level เป็นคำกล่าวของผู้ผลิตน้ำมัน การแสดงตราหรือข้อความว่าค่ายรถรับรองต้องมีหลักฐานการอนุมัติสำหรับสูตรนั้น ตรวจชื่อสูตรบนกระป๋องก่อนผูกรหัสขาย เนื่องจากผู้ผลิตยังมีสูตร GT2 และ Street Series ใช้ชื่อความหนืดซ้ำกับสินค้ากลุ่มอื่น [แค็ตตาล็อก VOLTRONIC ฉบับ 11/2024](https://www.voltronic-germany.com/cataloque/VOLTRONIC_Catalog_11-24.pdf) · [แค็ตตาล็อกผลิตภัณฑ์ผู้ผลิต](https://www.voltronic-germany.com/en/products/motor-oil/passenger-and-light-commercial/)

## หลักฐานเทียบรถกับน้ำมันเครื่อง

ผลต่อไปนี้ใช้เฉพาะรุ่นย่อยและฉบับคู่มือที่ระบุ เป็นผลเทียบเอกสารสำหรับตรวจ SKU ก่อนเผยแพร่ ไม่มีการอนุมานว่ารถทุกคันที่มีชื่อทะเบียนเหมือนกันใช้สเปกเดียวกัน

| รถและขอบเขต | สเปกหรือข้อมูลจากผู้ผลิตรถ | ผลเทียบ |
|---|---|---|
| New MG5 PRO 1.5L CVT คู่มือไทย 05/2024 | SAE 5W-30 และ ACEA A5/B5 ในสภาพอุณหภูมิปกติ ตารางของเหลวระบุ 4.1 ลิตร | 5W30 GT มีสเปกตรงตามเอกสาร ขนาด 4 ลิตรอย่างเดียวต่ำกว่าปริมาณในตาราง [คู่มือ MG](https://ex-prod.mgcars.com/th/pdf/AfterSalesService/57/new-mg5-pro-owner-manual-202405.pdf) |
| Volvo XC60 T5/T5 AWD เครื่อง B4204T11 คู่มือฉบับ 16w17 | VCC RBS0-2AE 0W-20 รวมกรองประมาณ 5.9 ลิตร | 0W20 RS-R ระบุเกรดและรหัสตรงกัน [คู่มือ Volvo](https://www.volvocars.com/th-th/support/car/xc60/16w17/article/d24bb7d1e21ec6e4c0a801e801cf6114/c0f6de6931fdbd61c0a801e8005888de/3b599b62f78d1b3ac0a801e80197d148/) |
| Volvo XC60 D4 AWD เครื่อง D5244T21 คู่มือเดียวกัน | ACEA A5/B5, SAE 0W-30 | ต่างจาก T5 ข้างต้น ยังไม่มีสูตร 0W-30 ที่ยืนยันได้ในแค็ตตาล็อกสินค้าไทย [คู่มือ Volvo](https://www.volvocars.com/th-th/support/car/xc60/16w17/article/d24bb7d1e21ec6e4c0a801e801cf6114/c0f6de6931fdbd61c0a801e8005888de/3b599b62f78d1b3ac0a801e80197d148/) |
| Nissan Almera คู่มือไทยฉบับ 03/2022 บท 9 | แนะนำ 0W-20 ระบุ API SN และ ILSAC GF-5 | 0W20 RS-R มี API SP และ GF-6A ซึ่ง API ระบุว่าใช้แทนหมวดเดิมได้สำหรับเครื่องยนต์เบนซิน [คู่มือ Nissan](https://www.nissan.co.th/content/dam/Nissan/th/owners/OwnerManual-170612/Owner-Manual-New-Nissan-Almera-TH-0322.pdf) · [ตารางเทียบ API](https://www.api.org/products-and-services/engine-oil/eolcs-categories-and-classifications/oil-categories) |
| Mazda2 SKYACTIV-G 1.3 คู่มือตระกูล New Mazda2 2019 | ระบุ 0W-20 API SN เป็นทางเลือกสำหรับเครื่องเบนซิน | 0W20 RS-R เข้าเกณฑ์นี้ แยกเครื่องดีเซล SKYACTIV-D 1.5 ออกจากผลนี้ [คู่มือ Mazda](https://www.mazda.co.th/globalassets/owners/servicing/owner-manual/new-mazda2-2019/om_newmazda2_quickguide.pdf) · [ตารางเทียบ API](https://www.api.org/products-and-services/engine-oil/eolcs-categories-and-classifications/oil-categories) |
| Toyota Yaris ATIV HEV Premium 2025 | รายการอะไหล่เช็กระยะของ Toyota Thailand ระบุน้ำมัน 0W-16 | ยังไม่มีสินค้าไทยยืนยันตรงกับเกรดที่ระบุ หากพิจารณาเกรดอื่นต้องตรวจคู่มือเฉพาะรุ่น [Toyota Thailand](https://aftersales.toyota.co.th/maintenance_lookup_all_duration?model=1167&type=n) |

สำหรับรุ่นอื่นในดัชนี สถานะคือพบชื่อจดทะเบียนและยังไม่มีผลจับคู่ การใช้ข้อมูลนี้ทำตัวกรองต้องแยกรุ่นปีและเครื่องยนต์ออกจากปีจดทะเบียน รวมทั้งแยกรถไฟฟ้าล้วน ไฮบริด ปลั๊กอินไฮบริด รถจักรยานยนต์ และรถงานหนัก ก่อนส่งผลลัพธ์ให้ลูกค้า
## แหล่งตรวจรุ่นย่อยเพิ่มเติม

ใช้ร่วมกับทะเบียนไทยเพื่อระบุเครื่องยนต์และหาคู่มือฉบับที่ตรงกับรถจริง เอกสารสเปกรถและหน้าบริการเป็นจุดค้นต่อ ยังไม่ยืนยันการใช้น้ำมันของยี่ห้อนั้น

| ยี่ห้อ | เอกสาร |
|---|---|
| Honda | [สเปกรุ่น City ตลาดไทย](https://www.honda.co.th/en/city/specification) |
| Isuzu | [ข้อมูลน้ำมันสังเคราะห์ของ Isuzu Thailand](https://www.isuzu-tis.com/service/parts/fully-synthetic) |
| Mitsubishi | [คู่มือ TRITON จาก Mitsubishi Thailand](https://www.mitsubishi-motors.co.th/content/dam/mitsubishi-motors-th/images/documents/owner-manual/2024/20%20TRITON%20%28ENG%29.pdf) |
| Subaru | [ตารางบำรุงรักษาตลาดไทย](https://www.subaru.asia/th/assets/subaru-service/subaru_maintainence_cost_2025.pdf?id=pfo95) |
| MG | [คู่มือ MG5 PRO ตลาดไทย](https://ex-prod.mgcars.com/th/pdf/AfterSalesService/57/new-mg5-pro-owner-manual-202405.pdf) |
| Nissan | [คู่มือ Almera ฉบับ 03/2022 ตลาดไทย](https://www.nissan.co.th/content/dam/Nissan/th/owners/OwnerManual-170612/Owner-Manual-New-Nissan-Almera-TH-0322.pdf) |
| BMW | [ศูนย์ข้อมูลเจ้าของรถประเทศไทย](https://www.bmw.co.th/th/more-bmw/customer-support.html) |
| Mercedes-Benz | [คู่มือดิจิทัล GLA SUV ตลาดไทย](https://www.mercedes-benz.co.th/th/passengercars/services/manuals.html/gla-suv-2025-10-h247-mbux/tips) |
| Audi | [ค้นคู่มือตาม VIN และตรวจตลาด](https://ownersmanual.audi.com/home/) |
| Volkswagen | [ระบบคู่มือ Volkswagen UK ตรวจตลาดก่อนใช้](https://www.volkswagen.co.uk/en/owners-and-services/my-car/manuals-landing.html) |
| Porsche | [ระบบคู่มือตามปีรุ่นหรือ VIN](https://ask.porsche.com/us/en-US/owner-manual/) |
| McLaren | [ศูนย์คู่มือเจ้าของรถ เลือกรุ่นและตลาด](https://cars.mclaren.com/fr_fr/ownership/service-and-maintenance/owners-handbook) |
| Lamborghini | [สเปก Huracán Tecnica สำหรับแยกรุ่น](https://www.lamborghini.com/original/DAM/lamborghini/facelift_2019/model_detail/huracan/tecnica/2024/03_27_brochure/HURACAN%20TECNICA_DIGITAL_BROCHURE_DE_2024.pdf) |
| Ferrari | [เอกสารเสริมคู่มือเจ้าของรถ ไม่ระบุสเปกน้ำมันรายรุ่น](https://cdn.ferrari.com/cms/network/media/pdf/886133_Ferrari_Regulatory_information_1ed_nov2021.pdf) |
| Alfa Romeo | [คู่มือ Giulia ปี 2024 ฉบับอเมริกาเหนือ ใช้ระบุตลาดของรถนำเข้า](https://vehicleinfo.mopar.com/assets/publications/en-us/Alfa_Romeo/2024/Giulia/5538899-24_GA_OM_EN_USC_DIGITAL_E1.pdf) |
| Hyundai | [รวมคู่มือเจ้าของรถ Hyundai Thailand](https://www.hyundai.com/th/th/service/owner-benefits/owners-manual) |
| Mazda | [คู่มือ Mazda2 แยกเบนซินและดีเซล](https://www.mazda.co.th/globalassets/owners/servicing/owner-manual/new-mazda2-2019/om_newmazda2_quickguide.pdf) |

