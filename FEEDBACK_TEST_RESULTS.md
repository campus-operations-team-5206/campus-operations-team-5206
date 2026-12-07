Arkadaşlar merhaba,

Test sonuç raporunuzu inceledim. Önceden başarısız olmuş veya çalıştırılmamış senaryoları yeniden ele almanız ve sonuçları gerekçeleriyle kaydetmeniz, bu dönem üzerinde durduğumuz doğrulama yaklaşımına uygun.

Özellikle iki noktayı olumlu değerlendiriyorum:

**1. Düzeltme ile doğrulamayı birbirinden ayırmışsınız.**

TC-12 ve TC-13 için kullanılan girdileri, görülen hata mesajlarını ve kayıt sayısının değişip değişmediğini belirtmeniz, sonucun anlaşılmasını kolaylaştırıyor. Negatif ve kesirli değerlerin yanında kabul edilen sınır değerlerini de ele almanız yerinde. Böylece yalnızca “hata düzeltildi” demekle kalmayıp düzeltmenin arayüzde nasıl değerlendirildiğini açıklamışsınız.

**2. Sonuçları açık ve ölçülü raporlamışsınız.**

DEMO/OBSERVED ayrımını üst bilgi, sayaçlar, uyarılar ve tablo rozetleri üzerinden incelemeniz değerli. TC-21’de filtreleme ve bazı etiketler çalışırken X eksenindeki sorunun devam ettiğini belirtmeniz de doğru bir mühendislik tutumu. Bir senaryonun bazı kontrollerinin başarılı olması, kalan sorunun gizlenmesini gerektirmez.

Raporları tamamlayacak iki küçük önerim var:

- Bu belgede TC-21 ve önizleme şeridi sorunu açık görünüyor; refactoring raporunda ise sonraki kontrollerle giderildikleri belirtiliyor. İlk koşum kaydını koruyarak buraya **“sonraki doğrulama” bağlantısı, tarih ve test edilen commit’i** ekleyin. Böylece iki belge arasındaki zaman sırası anlaşılır olur. Farklı koşumlarda kullanılan 15 ve 16 kayıtlık veri setlerini de ayrı belirtin.
- “Kısmi PASS” sonucunu daha açık hâle getirmek için TC-21’in alt kontrollerini ayrı yazabilirsiniz: filtreleme, çubuk üstü değerler ve X ekseni okunabilirliği. Test amacı okunabilirliği de gerektiriyorsa, genel sonuçta karşılanmayan koşulu görünür tutun.

Bir sonraki çalışmalarınızda tarayıcı sürümü, ekran boyutu, testi gerçekleştiren kişi ve ilgili ekran görüntüsü bağlantıları da kaydın yeniden değerlendirilmesini kolaylaştıracaktır. Ayrıca test amacıyla oluşturulan OBSERVED etiketli kayıtların gerçek saha ölçümü olmadığını açıkça belirtin; veri etiketi tek başına saha kanıtı oluşturmaz.

Bu dönem açısından, bulgulara geri dönmeniz ve doğrulama sürecini kayıt altına almanız önemli bir kazanım. Emeğinize sağlık.
