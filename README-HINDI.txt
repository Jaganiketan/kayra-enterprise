KAYRA ENTERPRISE — V2 BUILD (RULES-COMPATIBLE SOURCE PACKAGE)

इस पैकेज में
- index.html        : नया responsive storefront
- styles.css        : वेबसाइट की styling
- app.js            : Firebase catalogue, cart, checkout और WhatsApp handoff
- admin.html        : Admin V4 (पुराने products/categories/orders fields के साथ compatible)
- firebase.js       : मौजूदा Firebase project connection
- admin-v3-base.html: पुराने Admin V3 का सुरक्षित reference backup
- firestore.rules.example: केवल उदाहरण; इसे मौजूदा Firebase Rules पर सीधे publish न करें

मौजूदा Firebase प्रोजेक्ट
यह build उसी मौजूदा Firebase project ID kayraenterprise-8a2ec से जुड़ा है। नया Firebase project नहीं बनाया गया है।
यह वेबसाइट इन collections का उपयोग करती है:
products, categories, orders
Admin केवल पहले से मौजूद customers collection को पढ़ता है; checkout बिना स्पष्ट marketing consent के ग्राहक रिकॉर्ड नहीं बनाता।
किसी collection को delete या migrate न करें।

मुख्य सुविधाएँ
1. Product catalogue, category filter, search और price sorting
2. Product details, shopping bag/cart और checkout form
3. Checkout पर pending order Firestore के orders collection में save होता है
4. Checkout में customer marketing record नहीं बनाया जाता, क्योंकि live Rules केवल स्पष्ट website_popup consent वाले रिकॉर्ड स्वीकार करते हैं
5. Order submit होने के बाद WhatsApp message खुलता है; Send ग्राहक/दुकान को स्वयं दबाना होगा। यह automatic WhatsApp API notification नहीं है
6. Admin login Firebase Authentication और Admin UID check से सुरक्षित है
7. Admin में products/categories manage, पहले से मौजूद opted-in customers देखना और orders Accept/Reject/Complete करना शामिल है
8. Admin order list Firestore onSnapshot से live update होती है

जरूरी सुरक्षा नोट
- firestore.rules.example एक draft/example है, आपके Firebase Console की मौजूदा live Rules का export नहीं।
- इसे Firebase Console में सीधे paste/publish न करें। गलत Rules से मौजूदा website/admin का access टूट सकता है।
- Existing live Firestore Rules का backup लेकर, उनकी जाँच के बाद ही कोई बदलाव करें।
- Browser में Firebase web config रहना सामान्य है; वास्तविक सुरक्षा Firebase Authentication और Firestore Rules लागू करते हैं।
- Browser से आने वाले order price/stock को server-verified न मानें। Admin को order स्वीकार करने से पहले price और stock जाँचना चाहिए। पूरी server-side validation/anti-spam के लिए बाद में backend (Cloud Functions/Cloud Run) चाहिए; billing लागू हो सकती है।
- Cloudinary upload preset unsigned है; Cloudinary Console में file type/size restrictions भी सेट होनी चाहिए।

टेस्ट स्थिति
- JavaScript syntax check: PASS
- HTML parsing check: PASS
- Admin/Storefront DOM element reference check: PASS
- Firebase live login, Firestore Rules, real order write, Cloudinary upload और WhatsApp handoff: इस चैट से आपके Firebase/Cloudinary account में login करके live test नहीं किया जा सका। इन्हें live publish से पहले verify करना जरूरी है।

GitHub Pages deployment
1. पहले GitHub repository का backup/branch बनाएँ।
2. Repository root में index.html, admin.html, app.js, firebase.js और styles.css रखें।
3. admin-v3-base.html को backup के रूप में रखें; इसे admin.html के स्थान पर न रखें।
4. Firebase Rules को इस package की example file से replace न करें। Existing live rules की जाँच अलग से करें।
5. GitHub Pages publish होने के बाद storefront और /admin.html खोलकर test करें।

Storefront URL (existing project):
https://jaganiketan.github.io/kayra-enterprise/
Admin URL:
https://jaganiketan.github.io/kayra-enterprise/admin.html

नोट: इस चैट से GitHub खाते में सीधे commit/push या Firebase Console में Rules publish नहीं किया गया है। यह ZIP source package है; live website अभी बदली नहीं गई है।


MY ORDERS / LIVE TRACKING UPDATE
- Checkout creates the order and its public tracking summary together in one atomic Firestore batch.
- Customer saves the 16-character private tracking code and enters it in the My Orders section.
- The tracking summary contains order ID, item names/quantities, total and status only; it does not expose customer phone/address.
- The customer tracking page listens for live status changes while open. Reopening the page with the code shows the latest saved status.
- Admin status changes update the private order and public tracking summary in one batch.
- Before this works on the live site, review and publish firestore.rules.example in Firebase Console after taking a Rules backup. This has NOT been deployed to Firebase from this task.
- Existing orders created before this change without trackingCode cannot be tracked through the new My Orders section.
