/* =========================================================
   Roy Bari — i18n.js
   Drop-in multi-language support: English / বাংলা / हिन्दी

   HOW IT WORKS
   - Finds visible English text on the page and swaps it using the
     DICT table below (matching is by exact English text, whitespace
     ignored). No HTML changes needed.
   - Also translates aria-label / placeholder / title attributes,
     <title> and the meta description.
   - A MutationObserver translates content that about.js, events.js,
     etc. insert later (from Firebase) if the text is in DICT.
   - Adds a language dropdown to the nav automatically.
   - Remembers the choice in localStorage.

   ADD A NEW TRANSLATION: add a line to DICT:  ["English", "বাংলা", "हिन्दी"],

   FIREBASE CONTENT (names, descriptions, memories…):
   Store extra fields such as  description_bn / description_hi  in
   Firestore and read them with  SiteI18n.pick(doc, "description").
   Re-render when the language changes:
     document.addEventListener("sitelanguagechange", renderAgain);
   ========================================================= */

(function () {
    "use strict";

    var LANGS = { en: "English", bn: "বাংলা", hi: "हिन्दी" };
    var ATTRS = ["aria-label", "placeholder", "title"];

    /* ---------------- DICTIONARY: [English, Bengali, Hindi] ---------------- */
    var DICT = [
        /* ---- Header / nav ---- */
        ["ROY BARI", "রায় বাড়ি", "रॉय बाड़ी"],
        ["Est. 1671 · Nohari", "প্রতিষ্ঠিত ১৬৭১ · নোহারি", "स्थापित 1671 · नोहारी"],
        ["Home", "হোম", "होम"],
        ["About the Puja", "পুজো সম্পর্কে", "पूजा के बारे में"],
        ["Family Tree", "বংশলতিকা", "वंश वृक्ष"],
        ["Gallery", "গ্যালারি", "गैलरी"],
        ["Events", "অনুষ্ঠানসূচি", "कार्यक्रम"],
        ["Visit", "দর্শন", "दर्शन"],
        ["Others Temples", "অন্যান্য মন্দির", "अन्य मंदिर"],
        ["Contact", "যোগাযোগ", "संपर्क"],
        ["Toggle navigation", "নেভিগেশন খুলুন/বন্ধ করুন", "नेविगेशन खोलें/बंद करें"],
        ["Language", "ভাষা", "भाषा"],

        /* ---- Page title / meta ---- */
        ["About the Puja | Roy Bari", "পুজো সম্পর্কে | রায় বাড়ি", "पूजा के बारे में | रॉय बाड़ी"],
        ["Discover the idol makers, priests, rituals, old photographs, newspaper articles, and family memories of the Roy Bari Durga Puja.",
         "রায় বাড়ির দুর্গাপুজোর মূর্তিশিল্পী, পুরোহিত, আচার-অনুষ্ঠান, পুরনো ছবি, সংবাদপত্রের লেখা এবং পারিবারিক স্মৃতির সঙ্গে পরিচিত হোন।",
         "रॉय बाड़ी दुर्गा पूजा के मूर्तिकारों, पुरोहितों, अनुष्ठानों, पुरानी तस्वीरों, समाचार पत्रों के लेखों और पारिवारिक यादों को जानिए।"],

        /* ---- Hero ---- */
        ["The Story Behind the Puja", "পুজোর পেছনের গল্প", "पूजा के पीछे की कहानी"],
        ["People,", "মানুষ,", "लोग,"],
        ["Rituals & Memories", "আচার ও স্মৃতি", "अनुष्ठान और यादें"],
        ["The craftsmen who shape the Goddess, the priests who guide the sacred rituals, photographs from earlier generations, newspaper records, and memories preserved in the family's own words.",
         "যাঁরা দেবীর মূর্তি গড়েন সেই শিল্পীরা, পবিত্র আচার পরিচালনাকারী পুরোহিতেরা, আগের প্রজন্মের ছবি, সংবাদপত্রের নথি এবং পরিবারের নিজের কথায় সংরক্ষিত স্মৃতি।",
         "देवी को गढ़ने वाले कारीगर, पवित्र अनुष्ठानों का मार्गदर्शन करने वाले पुरोहित, पिछली पीढ़ियों की तस्वीरें, समाचार पत्रों के अभिलेख और परिवार के अपने शब्दों में सहेजी गई यादें।"],

        /* ---- Intro ---- */
        ["A tradition carried by many hands", "বহু হাতে বহমান এক ঐতিহ্য", "कई हाथों से आगे बढ़ती एक परंपरा"],
        ["The Roy Bari Durga Puja is a living tradition. Its continuity comes not only from rituals, but also from the craftsmen, priests, family members, photographs, memories, newspaper records, and stories passed from one generation to the next.",
         "রায় বাড়ির দুর্গাপুজো একটি জীবন্ত ঐতিহ্য। এর ধারাবাহিকতা শুধু আচার-অনুষ্ঠানে নয়, বরং শিল্পী, পুরোহিত, পরিবারের সদস্য, ছবি, স্মৃতি, সংবাদপত্রের নথি এবং প্রজন্ম থেকে প্রজন্মে বয়ে চলা গল্পেও নিহিত।",
         "रॉय बाड़ी की दुर्गा पूजा एक जीवंत परंपरा है। इसकी निरंतरता केवल अनुष्ठानों से नहीं, बल्कि कारीगरों, पुरोहितों, परिवारजनों, तस्वीरों, यादों, समाचार पत्रों के अभिलेखों और पीढ़ी-दर-पीढ़ी चली आ रही कहानियों से भी आती है।"],
        ["About page sections", "এই পাতার বিভাগসমূহ", "इस पृष्ठ के अनुभाग"],
        ["Idol Makers", "মূর্তিশিল্পী", "मूर्तिकार"],
        ["Priests", "পুরোহিত", "पुरोहित"],
        ["Old Pictures", "পুরনো ছবি", "पुरानी तस्वीरें"],
        ["Newspaper Articles", "সংবাদপত্রের লেখা", "समाचार पत्र के लेख"],
        ["Family Memories", "পারিবারিক স্মৃতি", "पारिवारिक यादें"],
        ["Rituals & Traditions", "আচার ও ঐতিহ্য", "अनुष्ठान और परंपराएँ"],

        /* ---- 01 Idol makers ---- */
        ["01 · The Idol Makers", "০১ · মূর্তিশিল্পীরা", "01 · मूर्तिकार"],
        ["The Hands Behind the Goddess", "দেবীর পেছনের হাত", "देवी के पीछे के हाथ"],
        ["The making of the Durga idol is itself part of the Puja tradition. From the first framework to the final decoration, each stage depends on the skill and experience of the craftsmen.",
         "দুর্গা প্রতিমা নির্মাণ নিজেই পুজোর ঐতিহ্যের অংশ। প্রথম কাঠামো থেকে শেষ সাজসজ্জা পর্যন্ত প্রতিটি ধাপ নির্ভর করে শিল্পীদের দক্ষতা ও অভিজ্ঞতার ওপর।",
         "दुर्गा प्रतिमा का निर्माण स्वयं पूजा की परंपरा का हिस्सा है। पहले ढाँचे से लेकर अंतिम सजावट तक, हर चरण कारीगरों के कौशल और अनुभव पर निर्भर करता है।"],
        ["A Craft Passed Down", "উত্তরাধিকারে পাওয়া শিল্প", "विरासत में मिली कला"],
        ["Generations of craftsmanship", "প্রজন্মের পর প্রজন্মের কারুশিল্প", "पीढ़ियों की कारीगरी"],
        ["The idol associated with the Roy Bari Puja has been shaped through a continuing relationship between the family and its craftsmen.",
         "রায় বাড়ির পুজোর প্রতিমা গড়ে উঠেছে পরিবার ও শিল্পীদের মধ্যে চলমান সম্পর্কের মাধ্যমে।",
         "रॉय बाड़ी की पूजा की प्रतिमा परिवार और कारीगरों के बीच चले आ रहे संबंध से आकार लेती आई है।"],
        ["Bamboo, straw, clay, sculpting, painting and decoration each require a different stage of careful work.",
         "বাঁশ, খড়, মাটি, ভাস্কর্য, রং ও সাজসজ্জা— প্রতিটির জন্য আলাদা আলাদা যত্নশীল ধাপের কাজ লাগে।",
         "बाँस, पुआल, मिट्टी, मूर्ति-गढ़न, रंगाई और सजावट— हर एक के लिए सावधानी भरा अलग चरण होता है।"],
        ["The finished Goddess carries the visual character of the Roy Bari tradition while also reflecting the individual skill of the present maker.",
         "সম্পূর্ণ প্রতিমা রায় বাড়ির ঐতিহ্যের রূপ বহন করে এবং একই সঙ্গে বর্তমান শিল্পীর নিজস্ব দক্ষতারও প্রতিফলন ঘটায়।",
         "तैयार प्रतिमा रॉय बाड़ी की परंपरा का स्वरूप धारण करती है और साथ ही वर्तमान मूर्तिकार के निजी कौशल को भी दर्शाती है।"],
        ["Current Idol Maker", "বর্তমান মূর্তিশিল্পী", "वर्तमान मूर्तिकार"],
        ["Loading...", "লোড হচ্ছে...", "लोड हो रहा है..."],
        ["Loading current idol maker information...", "বর্তমান মূর্তিশিল্পীর তথ্য লোড হচ্ছে...", "वर्तमान मूर्तिकार की जानकारी लोड हो रही है..."],
        ["Loading current idol maker...", "বর্তমান মূর্তিশিল্পী লোড হচ্ছে...", "वर्तमान मूर्तिकार लोड हो रहे हैं..."],
        ["Craft & Creation", "শিল্প ও সৃষ্টি", "कला और सृजन"],
        ["The Makers at Work", "কাজের মুহূর্তে শিল্পীরা", "काम करते कारीगर"],
        ["Photographs of the craftsmen and the different stages of idol making.",
         "শিল্পীদের ছবি এবং মূর্তি তৈরির বিভিন্ন ধাপ।",
         "कारीगरों की तस्वीरें और मूर्ति निर्माण के विभिन्न चरण।"],
        ["Loading photographs...", "ছবি লোড হচ্ছে...", "तस्वीरें लोड हो रही हैं..."],

        /* ---- 02 Priests ---- */
        ["02 · The Priests & Purohits", "০২ · পুরোহিতগণ", "02 · पुरोहित"],
        ["The Voices Behind the Sacred Rituals", "পবিত্র আচারের পেছনের কণ্ঠস্বর", "पवित्र अनुष्ठानों के पीछे की आवाज़ें"],
        ["The priests and purohits play an important role in maintaining the spiritual traditions of the Roy Bari Durga Puja. Through mantras, prayers, offerings and prescribed rituals, they guide the ceremonial observances throughout the Puja.",
         "রায় বাড়ির দুর্গাপুজোর আধ্যাত্মিক ঐতিহ্য রক্ষায় পুরোহিতদের ভূমিকা গুরুত্বপূর্ণ। মন্ত্র, প্রার্থনা, নৈবেদ্য ও বিধিবদ্ধ আচারের মাধ্যমে তাঁরা সারা পুজো জুড়ে অনুষ্ঠান পরিচালনা করেন।",
         "रॉय बाड़ी दुर्गा पूजा की आध्यात्मिक परंपराओं को बनाए रखने में पुरोहितों की अहम भूमिका है। मंत्रों, प्रार्थनाओं, अर्पण और विधिवत अनुष्ठानों के माध्यम से वे पूरी पूजा के दौरान समारोहों का संचालन करते हैं।"],
        ["Sacred Service", "পবিত্র সেবা", "पवित्र सेवा"],
        ["A tradition of worship", "উপাসনার ঐতিহ্য", "उपासना की परंपरा"],
        ["The priests associated with the Puja carry the responsibility of conducting the traditional ceremonies according to the customs followed by the family.",
         "পুজোর সঙ্গে যুক্ত পুরোহিতেরা পরিবারের অনুসৃত রীতি অনুযায়ী প্রথাগত অনুষ্ঠান পরিচালনার দায়িত্ব বহন করেন।",
         "पूजा से जुड़े पुरोहितों पर परिवार द्वारा निभाई जाने वाली रीतियों के अनुसार पारंपरिक समारोह संपन्न कराने की ज़िम्मेदारी होती है।"],
        ["From the invocation of the Goddess to the daily offerings and concluding ceremonies, their presence forms an essential part of the Puja.",
         "দেবীর আবাহন থেকে দৈনন্দিন নৈবেদ্য ও সমাপনী অনুষ্ঠান পর্যন্ত, তাঁদের উপস্থিতি পুজোর এক অপরিহার্য অংশ।",
         "देवी के आवाहन से लेकर दैनिक अर्पण और समापन समारोहों तक, उनकी उपस्थिति पूजा का अनिवार्य हिस्सा है।"],
        ["Their knowledge of Sanskrit mantras, rituals and traditional practices helps preserve the ceremonial character of the Roy Bari Durga Puja.",
         "সংস্কৃত মন্ত্র, আচার ও প্রথাগত রীতি সম্পর্কে তাঁদের জ্ঞান রায় বাড়ির দুর্গাপুজোর আনুষ্ঠানিক চরিত্র রক্ষা করতে সাহায্য করে।",
         "संस्कृत मंत्रों, अनुष्ठानों और पारंपरिक प्रथाओं का उनका ज्ञान रॉय बाड़ी दुर्गा पूजा के अनुष्ठानिक स्वरूप को सुरक्षित रखने में मदद करता है।"],
        ["Current Priest", "বর্তমান পুরোহিত", "वर्तमान पुरोहित"],
        ["Loading current priest information...", "বর্তমান পুরোহিতের তথ্য লোড হচ্ছে...", "वर्तमान पुरोहित की जानकारी लोड हो रही है..."],
        ["Loading priest information...", "পুরোহিতের তথ্য লোড হচ্ছে...", "पुरोहित की जानकारी लोड हो रही है..."],
        ["The People Behind the Puja", "পুজোর পেছনের মানুষ", "पूजा के पीछे के लोग"],
        ["Priests & Ceremonial Moments", "পুরোহিত ও আনুষ্ঠানিক মুহূর্ত", "पुरोहित और अनुष्ठान के क्षण"],
        ["Photographs and memories documenting the priests, purohits and important ceremonial moments of the Puja.",
         "পুরোহিত ও পুজোর গুরুত্বপূর্ণ আনুষ্ঠানিক মুহূর্তগুলির ছবি ও স্মৃতির সংকলন।",
         "पुरोहितों और पूजा के महत्वपूर्ण अनुष्ठानिक क्षणों को दर्ज करती तस्वीरें और यादें।"],

        /* ---- 03 Old pictures ---- */
        ["03 · From the Old Albums", "০৩ · পুরনো অ্যালবাম থেকে", "03 · पुराने एल्बम से"],
        ["Photographs From Another Time", "অন্য সময়ের ছবি", "बीते समय की तस्वीरें"],
        ["Historical photographs preserved by the family, showing earlier Puja celebrations, the house, the idol, and generations of family members.",
         "পরিবারের সংরক্ষিত ঐতিহাসিক ছবি— আগের দিনের পুজোর উদ্‌যাপন, বাড়ি, প্রতিমা এবং পরিবারের বিভিন্ন প্রজন্ম।",
         "परिवार द्वारा सहेजी गई ऐतिहासिक तस्वीरें, जिनमें पहले की पूजा के उत्सव, घर, प्रतिमा और परिवार की कई पीढ़ियाँ दिखती हैं।"],
        ["Old photographs slideshow", "পুরনো ছবির স্লাইডশো", "पुरानी तस्वीरों का स्लाइडशो"],
        ["Loading old photographs...", "পুরনো ছবি লোড হচ্ছে...", "पुरानी तस्वीरें लोड हो रही हैं..."],

        /* ---- 04 Newspapers ---- */
        ["04 · From the Newspapers", "০৪ · সংবাদপত্র থেকে", "04 · समाचार पत्रों से"],
        ["The Puja in the Press", "সংবাদপত্রে পুজো", "समाचार पत्रों में पूजा"],
        ["Newspaper reports, magazine features, and published articles that have documented the Roy Bari Durga Puja, its traditions, and its place in the history of the region.",
         "রায় বাড়ির দুর্গাপুজো, তার ঐতিহ্য এবং অঞ্চলের ইতিহাসে তার স্থান নিয়ে প্রকাশিত সংবাদপত্রের প্রতিবেদন, পত্রিকার ফিচার ও লেখা।",
         "रॉय बाड़ी दुर्गा पूजा, उसकी परंपराओं और क्षेत्र के इतिहास में उसके स्थान को दर्ज करने वाली समाचार रिपोर्टें, पत्रिका के फ़ीचर और प्रकाशित लेख।"],
        ["Loading newspaper articles...", "সংবাদপত্রের লেখা লোড হচ্ছে...", "समाचार पत्र के लेख लोड हो रहे हैं..."],
        ["Newspaper Archive", "সংবাদপত্র সংগ্রহশালা", "समाचार पत्र अभिलेखागार"],
        ["Newspaper clippings and published articles are preserved as part of the Roy Bari family archive.",
         "সংবাদপত্রের কাটিং ও প্রকাশিত লেখাগুলি রায় বাড়ির পারিবারিক সংগ্রহশালার অংশ হিসেবে সংরক্ষিত।",
         "समाचार पत्रों की कतरनें और प्रकाशित लेख रॉय बाड़ी के पारिवारिक अभिलेखागार के हिस्से के रूप में सुरक्षित हैं।"],

        /* ---- 05 Memories ---- */
        ["05 · Family Memories", "০৫ · পারিবারিক স্মৃতি", "05 · पारिवारिक यादें"],
        ["In Their Own Words", "তাঁদের নিজের কথায়", "उनके अपने शब्दों में"],
        ["Memories, recollections, stories, and personal words shared by members of the Roy Bari family.",
         "রায় বাড়ির সদস্যদের ভাগ করে নেওয়া স্মৃতি, স্মরণ, গল্প এবং ব্যক্তিগত কথা।",
         "रॉय बाड़ी परिवार के सदस्यों द्वारा साझा की गई यादें, संस्मरण, कहानियाँ और निजी शब्द।"],
        ["Loading family memories...", "পারিবারিক স্মৃতি লোড হচ্ছে...", "पारिवारिक यादें लोड हो रही हैं..."],
        ["Have a memory, photograph, letter, or story to contribute?",
         "আপনার কাছে কি কোনো স্মৃতি, ছবি, চিঠি বা গল্প আছে যা দিতে চান?",
         "क्या आपके पास कोई याद, तस्वीर, पत्र या कहानी है जो आप देना चाहते हैं?"],
        ["Get in touch with the family.", "পরিবারের সঙ্গে যোগাযোগ করুন।", "परिवार से संपर्क करें।"],

        /* ---- 06 Rituals ---- */
        ["06 · Rituals & Traditions", "০৬ · আচার ও ঐতিহ্য", "06 · अनुष्ठान और परंपराएँ"],
        ["What Happens During the Puja this Year", "এ বছর পুজোয় কী কী হবে", "इस वर्ष पूजा में क्या होता है"],
        ["Explore the important rituals of the Roy Bari Puja and understand the meaning behind the traditions.",
         "রায় বাড়ির পুজোর গুরুত্বপূর্ণ আচারগুলি জানুন এবং ঐতিহ্যের পেছনের অর্থ বুঝুন।",
         "रॉय बाड़ी पूजा के महत्वपूर्ण अनुष्ठानों को जानिए और परंपराओं के पीछे का अर्थ समझिए।"],
        ["Rituals scheduled in the Puja calendar are listed here with their dates and timings, alongside the meaning and tradition behind each one. The complete calendar, with every event, is on the",
         "পুজোর ক্যালেন্ডারে নির্ধারিত আচারগুলি তারিখ ও সময়সহ এখানে তালিকাভুক্ত, সঙ্গে প্রতিটির অর্থ ও ঐতিহ্য। সব অনুষ্ঠানসহ সম্পূর্ণ ক্যালেন্ডার পাবেন",
         "पूजा कैलेंडर में निर्धारित अनुष्ठान उनकी तिथियों और समय के साथ यहाँ सूचीबद्ध हैं, साथ में हर एक का अर्थ और परंपरा भी। सभी कार्यक्रमों वाला पूरा कैलेंडर यहाँ है:"],
        ["Events page", "অনুষ্ঠান পাতায়", "कार्यक्रम पृष्ठ पर"],
        ["Loading rituals...", "আচারগুলি লোড হচ্ছে...", "अनुष्ठान लोड हो रहे हैं..."],

        /* ---- Footer ---- */
        ["Roy Bari", "রায় বাড়ি", "रॉय बाड़ी"],
        ["V8J4+5FF, Chhota Nohari, West Bengal 721121", "V8J4+5FF, ছোট নোহারি, পশ্চিমবঙ্গ ৭২১১২১", "V8J4+5FF, छोटा नोहारी, पश्चिम बंगाल 721121"],
        ["Explore", "ঘুরে দেখুন", "देखें"],
        ["Location & Directions", "অবস্থান ও দিকনির্দেশ", "स्थान और दिशा-निर्देश"],
        ["Get in Touch", "যোগাযোগ করুন", "संपर्क करें"],
        ["© 2026 Roy Bari. A family archive, not a commercial event.",
         "© ২০২৬ রায় বাড়ি। এটি একটি পারিবারিক সংগ্রহশালা, বাণিজ্যিক অনুষ্ঠান নয়।",
         "© 2026 रॉय बाड़ी। यह एक पारिवारिक अभिलेखागार है, व्यावसायिक आयोजन नहीं।"],

        /* =====================================================
           SHARED EXTRAS
           ===================================================== */
        ["Other Temples", "অন্যান্য মন্দির", "अन्य मंदिर"],
        ["Related Temples", "সম্পর্কিত মন্দির", "संबंधित मंदिर"],
        ["Durga Puja", "দুর্গাপুজো", "दुर्गा पूजा"],
        ["Toggle menu", "মেনু খুলুন/বন্ধ করুন", "मेनू खोलें/बंद करें"],
        ["V8J4+5FF,", "V8J4+5FF,", "V8J4+5FF,"],
        ["Chhota Nohari,", "ছোট নোহারি,", "छोटा नोहारी,"],
        ["West Bengal 721121", "পশ্চিমবঙ্গ ৭২১১২১", "पश्चिम बंगाल 721121"],
        ["V8J4+5FF, Chhota Nohari, West Bengal, 721121", "V8J4+5FF, ছোট নোহারি, পশ্চিমবঙ্গ, ৭২১১২১", "V8J4+5FF, छोटा नोहारी, पश्चिम बंगाल, 721121"],
        ["Family archive of the Roy Bari Durga Puja.", "রায় বাড়ির দুর্গাপুজোর পারিবারিক সংগ্রহশালা।", "रॉय बाड़ी दुर्गा पूजा का पारिवारिक अभिलेखागार।"],
        ["Puja Calendar", "পুজোর পঞ্জিকা", "पूजा कैलेंडर"],
        ["Visitor Guide", "দর্শনার্থী নির্দেশিকা", "आगंतुक मार्गदर्शिका"],
        ["Contact the Family", "পরিবারের সঙ্গে যোগাযোগ করুন", "परिवार से संपर्क करें"],
        ["Days", "দিন", "दिन"],
        ["Hours", "ঘণ্টা", "घंटे"],
        ["Minutes", "মিনিট", "मिनट"],
        ["Seconds", "সেকেন্ড", "सेकंड"],
        ["Location", "অবস্থান", "स्थान"],
        ["Address", "ঠিকানা", "पता"],
        ["Rituals", "আচার", "अनुष्ठान"],

        /* =====================================================
           HOME (index.html)
           ===================================================== */
        ["Roy Bari Durga Puja", "রায় বাড়ি দুর্গাপুজো", "रॉय बाड़ी दुर्गा पूजा"],
        ["The digital home of Roy Bari Durga Puja — its traditions, idol makers, rituals, family memories, photographs, and living history.",
         "রায় বাড়ি দুর্গাপুজোর ডিজিটাল ঠিকানা— এর ঐতিহ্য, মূর্তিশিল্পী, আচার, পারিবারিক স্মৃতি, ছবি এবং জীবন্ত ইতিহাস।",
         "रॉय बाड़ी दुर्गा पूजा का डिजिटल घर— इसकी परंपराएँ, मूर्तिकार, अनुष्ठान, पारिवारिक यादें, तस्वीरें और जीवंत इतिहास।"],
        ["A Bonedi Bari of Nohari", "নোহারির এক বনেদি বাড়ি", "नोहारी की एक बनेदी बाड़ी"],
        ["Not simply a website about Durga Puja — the digital home of one family's living tradition.",
         "শুধু দুর্গাপুজো নিয়ে একটি ওয়েবসাইট নয়— একটি পরিবারের জীবন্ত ঐতিহ্যের ডিজিটাল ঠিকানা।",
         "केवल दुर्गा पूजा के बारे में एक वेबसाइट नहीं— एक परिवार की जीवंत परंपरा का डिजिटल घर।"],
        ["Counting down to the next Puja ritual", "পরবর্তী পুজোর আচারের উল্টো গণনা", "अगले पूजा अनुष्ठान की उलटी गिनती"],
        ["Next Puja ritual", "পরবর্তী পুজোর আচার", "अगला पूजा अनुष्ठान"],
        ["Listen to the current event", "বর্তমান অনুষ্ঠানটি শুনুন", "वर्तमान कार्यक्रम सुनें"],
        ["Countdown event audio", "কাউন্টডাউন অনুষ্ঠানের অডিও", "काउंटडाउन कार्यक्रम का ऑडियो"],
        ["Discover the Puja", "পুজোকে জানুন", "पूजा को जानिए"],
        ["See the Events", "অনুষ্ঠানগুলি দেখুন", "कार्यक्रम देखें"],
        ["Years of tradition", "বছরের ঐতিহ্য", "वर्षों की परंपरा"],
        ["10th", "১০ম", "10वीं"],
        ["Generation", "প্রজন্ম", "पीढ़ी"],
        ["Living", "জীবন্ত", "जीवंत"],
        ["Tradition", "ঐতিহ্য", "परंपरा"],
        ["Where to begin", "কোথা থেকে শুরু করবেন", "कहाँ से शुरू करें"],
        ["Find your way into the Bari", "বাড়ির ভেতরে প্রবেশের পথ খুঁজুন", "बाड़ी में प्रवेश का अपना रास्ता खोजिए"],
        ["Discover the people, rituals, photographs, and stories that keep the Roy Bari tradition alive.",
         "রায় বাড়ির ঐতিহ্যকে বাঁচিয়ে রাখা মানুষ, আচার, ছবি ও গল্পগুলি জানুন।",
         "रॉय बाड़ी की परंपरा को जीवित रखने वाले लोगों, अनुष्ठानों, तस्वीरों और कहानियों को जानिए।"],
        ["Meet the idol makers, discover important rituals, explore old photographs, and read memories in the family's own words.",
         "মূর্তিশিল্পীদের সঙ্গে পরিচিত হোন, গুরুত্বপূর্ণ আচার জানুন, পুরনো ছবি দেখুন এবং পরিবারের নিজের কথায় স্মৃতি পড়ুন।",
         "मूर्तिकारों से मिलिए, महत्वपूर्ण अनुष्ठान जानिए, पुरानी तस्वीरें देखिए और परिवार के अपने शब्दों में यादें पढ़िए।"],
        ["Explore generations of the Roy family and follow the connections that shaped the Bari.",
         "রায় পরিবারের বিভিন্ন প্রজন্মকে জানুন এবং বাড়িকে গড়ে তোলা সম্পর্কগুলি অনুসরণ করুন।",
         "रॉय परिवार की पीढ़ियों को जानिए और बाड़ी को गढ़ने वाले संबंधों को समझिए।"],
        ["Gallery & Films", "গ্যালারি ও চলচ্চিত্র", "गैलरी और फ़िल्में"],
        ["Photographs of the idol, courtyard, family, rituals, old images, comparisons, and films from the archive.",
         "সংগ্রহশালা থেকে প্রতিমা, উঠোন, পরিবার, আচার, পুরনো ছবি, তুলনা এবং চলচ্চিত্র।",
         "अभिलेखागार से प्रतिमा, आँगन, परिवार, अनुष्ठान, पुरानी तस्वीरें, तुलनाएँ और फ़िल्में।"],
        ["Follow the Puja day by day, from Mahalaya through Dashami, with ritual timings and upcoming events.",
         "মহালয়া থেকে দশমী পর্যন্ত পুজোকে দিনের পর দিন অনুসরণ করুন, আচারের সময় ও আসন্ন অনুষ্ঠানসহ।",
         "महालया से दशमी तक पूजा को दिन-प्रतिदिन देखिए, अनुष्ठानों के समय और आगामी कार्यक्रमों के साथ।"],
        ["In the family's own words", "পরিবারের নিজের কথায়", "परिवार के अपने शब्दों में"],
        ["“Without the bael flower, the sandhi puja is incomplete on the day of ashtami.”",
         "“বেলপাতা ছাড়া অষ্টমীর দিন সন্ধিপুজো অসম্পূর্ণ থেকে যায়।”",
         "“बेल के बिना अष्टमी के दिन संधि पूजा अधूरी रहती है।”"],
        ["A memory preserved in the family archive, reflecting the quiet discipline and devotion surrounding the Puja.",
         "পারিবারিক সংগ্রহশালায় সংরক্ষিত একটি স্মৃতি, যা পুজোকে ঘিরে থাকা নীরব নিয়ম ও ভক্তির প্রতিফলন।",
         "पारिवारिक अभिलेखागार में सहेजी एक याद, जो पूजा से जुड़े शांत अनुशासन और भक्ति को दर्शाती है।"],
        ["Read More Memories", "আরও স্মৃতি পড়ুন", "और यादें पढ़ें"],
        ["Plan your visit", "আপনার দর্শনের পরিকল্পনা করুন", "अपनी यात्रा की योजना बनाइए"],
        ["Come see the Bari for yourself", "নিজে এসে বাড়িটি দেখে যান", "स्वयं आकर बाड़ी देखिए"],
        ["Find the location, directions, visitor information, and ways to contact the family.",
         "অবস্থান, দিকনির্দেশ, দর্শনার্থীদের তথ্য এবং পরিবারের সঙ্গে যোগাযোগের উপায় জানুন।",
         "स्थान, दिशा-निर्देश, आगंतुकों की जानकारी और परिवार से संपर्क के तरीके जानिए।"],
        ["Puja Events & Timings", "পুজোর অনুষ্ঠান ও সময়সূচি", "पूजा कार्यक्रम और समय"],

        /* =====================================================
           CONTACT
           ===================================================== */
        ["Contact | Roy Bari Durga Puja", "যোগাযোগ | রায় বাড়ি দুর্গাপুজো", "संपर्क | रॉय बाड़ी दुर्गा पूजा"],
        ["Get in touch with Roy Bari regarding the Durga Puja, visits, family archive, and general enquiries.",
         "দুর্গাপুজো, দর্শন, পারিবারিক সংগ্রহশালা ও সাধারণ জিজ্ঞাসার জন্য রায় বাড়ির সঙ্গে যোগাযোগ করুন।",
         "दुर्गा पूजा, दर्शन, पारिवारिक अभिलेखागार और सामान्य पूछताछ के लिए रॉय बाड़ी से संपर्क करें।"],
        ["Contact Roy Bari", "রায় বাড়ির সঙ্গে যোগাযোগ", "रॉय बाड़ी से संपर्क"],
        ["For questions about the Puja, visiting the Bari, the family archive, or general enquiries, please get in touch.",
         "পুজো, বাড়ি দর্শন, পারিবারিক সংগ্রহশালা বা যেকোনো সাধারণ জিজ্ঞাসার জন্য অনুগ্রহ করে যোগাযোগ করুন।",
         "पूजा, बाड़ी के दर्शन, पारिवारिक अभिलेखागार या सामान्य पूछताछ के लिए कृपया संपर्क करें।"],
        ["Reach the Roy Bari", "রায় বাড়িতে যোগাযোগ করুন", "रॉय बाड़ी तक पहुँचें"],
        ["Contact information is maintained directly through the family archive.",
         "যোগাযোগের তথ্য সরাসরি পারিবারিক সংগ্রহশালার মাধ্যমে হালনাগাদ রাখা হয়।",
         "संपर्क जानकारी सीधे पारिवारिक अभिलेखागार के माध्यम से अद्यतन रखी जाती है।"],
        ["Email", "ইমেল", "ईमेल"],
        ["Phone", "ফোন", "फ़ोन"],
        ["Connect", "যুক্ত হোন", "जुड़िए"],
        ["Send an Enquiry", "জিজ্ঞাসা পাঠান", "पूछताछ भेजें"],
        ["Have a question about the Puja, visiting the Bari, or the family archive? Send us a message.",
         "পুজো, বাড়ি দর্শন বা পারিবারিক সংগ্রহশালা নিয়ে কোনো প্রশ্ন আছে? আমাদের একটি বার্তা পাঠান।",
         "पूजा, बाड़ी के दर्शन या पारिवारिक अभिलेखागार के बारे में कोई प्रश्न है? हमें संदेश भेजें।"],
        ["Your Name", "আপনার নাম", "आपका नाम"],
        ["Enter your name", "আপনার নাম লিখুন", "अपना नाम लिखें"],
        ["Email Address", "ইমেল ঠিকানা", "ईमेल पता"],
        ["Reason for Contact", "যোগাযোগের কারণ", "संपर्क का कारण"],
        ["Select an option", "একটি বিকল্প বেছে নিন", "एक विकल्प चुनें"],
        ["Puja enquiry", "পুজো সংক্রান্ত জিজ্ঞাসা", "पूजा संबंधी पूछताछ"],
        ["Visit enquiry", "দর্শন সংক্রান্ত জিজ্ঞাসা", "दर्शन संबंधी पूछताछ"],
        ["Family archive", "পারিবারিক সংগ্রহশালা", "पारिवारिक अभिलेखागार"],
        ["General enquiry", "সাধারণ জিজ্ঞাসা", "सामान्य पूछताछ"],
        ["Other", "অন্যান্য", "अन्य"],
        ["Message", "বার্তা", "संदेश"],
        ["Write your message...", "আপনার বার্তা লিখুন...", "अपना संदेश लिखें..."],
        ["Send Message", "বার্তা পাঠান", "संदेश भेजें"],

        /* =====================================================
           EVENTS
           ===================================================== */
        ["Events | Roy Bari Durga Puja", "অনুষ্ঠানসূচি | রায় বাড়ি দুর্গাপুজো", "कार्यक्रम | रॉय बाड़ी दुर्गा पूजा"],
        ["The Durga Puja events and rituals of Roy Bari — from Mahalaya to Dashami.",
         "রায় বাড়ির দুর্গাপুজোর অনুষ্ঠান ও আচার— মহালয়া থেকে দশমী পর্যন্ত।",
         "रॉय बाड़ी की दुर्गा पूजा के कार्यक्रम और अनुष्ठान— महालया से दशमी तक।"],
        ["The Puja Calendar", "পুজোর পঞ্জিকা", "पूजा कैलेंडर"],
        ["The Days We Keep", "যে দিনগুলি আমরা পালন করি", "वे दिन जिन्हें हम निभाते हैं"],
        ["From Mahalaya to Dashami, discover the rituals, gatherings, and traditions that mark the days of the Roy Bari Durga Puja.",
         "মহালয়া থেকে দশমী পর্যন্ত রায় বাড়ির দুর্গাপুজোর দিনগুলিকে চিহ্নিত করা আচার, সমাবেশ ও ঐতিহ্যগুলি জানুন।",
         "महालया से दशमी तक, रॉय बाड़ी दुर्गा पूजा के दिनों को चिह्नित करने वाले अनुष्ठानों, समागमों और परंपराओं को जानिए।"],
        ["Next at the Bari", "বাড়িতে এরপর", "बाड़ी में अगला"],
        ["Loading the next Puja event...", "পরবর্তী পুজোর অনুষ্ঠান লোড হচ্ছে...", "अगला पूजा कार्यक्रम लोड हो रहा है..."],
        ["View Event Image", "অনুষ্ঠানের ছবি দেখুন", "कार्यक्रम की तस्वीर देखें"],
        ["The Calendar", "পঞ্জিকা", "कैलेंडर"],
        ["The Puja, Day by Day", "পুজো, দিনে দিনে", "पूजा, दिन-प्रतिदिन"],
        ["Each day carries its own ritual, rhythm, and place in the family's tradition.",
         "প্রতিটি দিনের নিজস্ব আচার, ছন্দ এবং পরিবারের ঐতিহ্যে নিজস্ব স্থান আছে।",
         "हर दिन का अपना अनुष्ठान, अपनी लय और परिवार की परंपरा में अपना स्थान है।"],
        ["Filter events", "অনুষ্ঠান ছাঁকুন", "कार्यक्रम फ़िल्टर करें"],
        ["All Days", "সব দিন", "सभी दिन"],
        ["Family", "পরিবার", "परिवार"],
        ["Visitors", "দর্শনার্থী", "आगंतुक"],
        ["Culturals", "সাংস্কৃতিক", "सांस्कृतिक"],
        ["Loading events...", "অনুষ্ঠান লোড হচ্ছে...", "कार्यक्रम लोड हो रहे हैं..."],
        ["Please wait while the Puja calendar is loaded.", "পুজোর পঞ্জিকা লোড হচ্ছে, অনুগ্রহ করে অপেক্ষা করুন।", "पूजा कैलेंडर लोड हो रहा है, कृपया प्रतीक्षा करें।"],
        ["Roy Bari Event", "রায় বাড়ির অনুষ্ঠান", "रॉय बाड़ी कार्यक्रम"],
        ["Event", "অনুষ্ঠান", "कार्यक्रम"],
        ["Loading image...", "ছবি লোড হচ্ছে...", "तस्वीर लोड हो रही है..."],
        ["Image could not be loaded.", "ছবি লোড করা যায়নি।", "तस्वीर लोड नहीं हो सकी।"],
        ["Please make sure the Google Drive file is shared as \"Anyone with the link\".",
         "অনুগ্রহ করে নিশ্চিত করুন Google Drive ফাইলটি \"লিঙ্ক আছে এমন যে কেউ\" হিসেবে শেয়ার করা আছে।",
         "कृपया सुनिश्चित करें कि Google Drive फ़ाइल \"लिंक वाला कोई भी\" के रूप में साझा की गई है।"],
        /* words that events.js may insert (edit/extend after checking events.js) */
        ["Upcoming", "আসন্ন", "आगामी"],
        ["Ongoing", "চলমান", "जारी"],
        ["Ended", "সমাপ্ত", "समाप्त"],
        ["Today", "আজ", "आज"],

        /* =====================================================
           FAMILY TREE
           ===================================================== */
        ["Roy Bari — Family Tree", "রায় বাড়ি — বংশলতিকা", "रॉय बाड़ी — वंश वृक्ष"],
        ["Explore the Roy Bari family tree and genealogy, preserving generations of the Roy family across centuries.",
         "রায় বাড়ির বংশলতিকা ও বংশপরিচয় দেখুন, যা শতাব্দীর পর শতাব্দী ধরে রায় পরিবারের প্রজন্মগুলিকে সংরক্ষণ করেছে।",
         "रॉय बाड़ी का वंश वृक्ष और वंशावली देखिए, जो सदियों से रॉय परिवार की पीढ़ियों को सहेजे हुए है।"],
        ["The generations of the Roy family, preserved across centuries.",
         "শতাব্দী জুড়ে সংরক্ষিত রায় পরিবারের প্রজন্মগুলি।",
         "सदियों से सहेजी गई रॉय परिवार की पीढ़ियाँ।"],
        ["The Family Archive", "পারিবারিক সংগ্রহশালা", "पारिवारिक अभिलेखागार"],
        ["The Roy Family Tree", "রায় পরিবারের বংশলতিকা", "रॉय परिवार का वंश वृक्ष"],
        ["Explore the generations of the Roy family, follow family connections, and select any name to view its recorded details.",
         "রায় পরিবারের প্রজন্মগুলি দেখুন, পারিবারিক সম্পর্ক অনুসরণ করুন এবং যেকোনো নামে ক্লিক করে নথিভুক্ত তথ্য দেখুন।",
         "रॉय परिवार की पीढ़ियों को देखिए, पारिवारिक संबंधों का अनुसरण कीजिए और किसी भी नाम को चुनकर दर्ज विवरण देखिए।"],
        ["Find a name...", "নাম খুঁজুন...", "नाम खोजें..."],
        ["Find a family member by name", "নাম দিয়ে পরিবারের সদস্য খুঁজুন", "नाम से परिवार का सदस्य खोजें"],
        ["Zoom controls", "জুম নিয়ন্ত্রণ", "ज़ूम नियंत्रण"],
        ["Zoom out", "ছোট করুন", "छोटा करें"],
        ["Zoom in", "বড় করুন", "बड़ा करें"],
        ["Reset zoom", "জুম রিসেট করুন", "ज़ूम रीसेट करें"],
        ["Show Fathers", "পিতৃপুরুষদের দেখান", "पूर्वज पिता दिखाएँ"],
        ["Loading family tree...", "বংশলতিকা লোড হচ্ছে...", "वंश वृक्ष लोड हो रहा है..."],
        ["Drag to pan", "টেনে সরান", "खींचकर खिसकाएँ"],
        ["click a card for details", "বিস্তারিত দেখতে কার্ডে ক্লিক করুন", "विवरण के लिए कार्ड पर क्लिक करें"],
        ["A recorded photograph of the Roy family tree.", "রায় পরিবারের বংশলতিকার একটি নথিভুক্ত ছবি।", "रॉय परिवार के वंश वृक्ष की एक दर्ज तस्वीर।"],
        ["Loading photo...", "ছবি লোড হচ্ছে...", "तस्वीर लोड हो रही है..."],
        ["View larger family photo", "পারিবারিক ছবিটি বড় করে দেখুন", "पारिवारिक तस्वीर बड़ी करके देखें"],
        ["Close person details", "ব্যক্তির তথ্য বন্ধ করুন", "व्यक्ति का विवरण बंद करें"],
        ["Close fathers list", "পিতৃপুরুষদের তালিকা বন্ধ করুন", "पूर्वज पिताओं की सूची बंद करें"],
        ["Close photo", "ছবি বন্ধ করুন", "तस्वीर बंद करें"],

        /* =====================================================
           GALLERY
           ===================================================== */
        ["Gallery | Roy Bari Durga Puja", "গ্যালারি | রায় বাড়ি দুর্গাপুজো", "गैलरी | रॉय बाड़ी दुर्गा पूजा"],
        ["Photographs and films from the Roy Bari Durga Puja family archive.",
         "রায় বাড়ি দুর্গাপুজোর পারিবারিক সংগ্রহশালা থেকে ছবি ও চলচ্চিত্র।",
         "रॉय बाड़ी दुर्गा पूजा के पारिवारिक अभिलेखागार से तस्वीरें और फ़िल्में।"],
        ["Experience", "অভিজ্ঞতা", "अनुभव"],
        ["& Films", "ও চলচ্চিত্র", "और फ़िल्में"],
        ["The courtyard, the idol, the family, and generations of the Roy Bari preserved in photographs and film.",
         "উঠোন, প্রতিমা, পরিবার এবং রায় বাড়ির বহু প্রজন্ম ছবি ও চলচ্চিত্রে সংরক্ষিত।",
         "आँगन, प्रतिमा, परिवार और रॉय बाड़ी की पीढ़ियाँ तस्वीरों और फ़िल्म में सुरक्षित।"],
        ["Photo Gallery", "ছবির গ্যালারি", "फ़ोटो गैलरी"],
        ["The House, The Idol,", "বাড়ি, প্রতিমা,", "घर, प्रतिमा,"],
        ["The Rituals", "আচার-অনুষ্ঠান", "अनुष्ठान"],
        ["Photographs from the Roy Bari family archive.", "রায় বাড়ির পারিবারিক সংগ্রহশালা থেকে ছবি।", "रॉय बाड़ी के पारिवारिक अभिलेखागार से तस्वीरें।"],
        ["Previous photographs", "আগের ছবিগুলি", "पिछली तस्वीरें"],
        ["Next photographs", "পরের ছবিগুলি", "अगली तस्वीरें"],
        ["Then & Now", "তখন ও এখন", "तब और अब"],
        ["The Roy Bari Through Time", "কালের পথে রায় বাড়ি", "समय के साथ रॉय बाड़ी"],
        ["Historical photographs placed beside photographs from today.",
         "ঐতিহাসিক ছবির পাশে আজকের ছবি।",
         "ऐतिहासिक तस्वीरों के साथ आज की तस्वीरें।"],
        ["Loading comparison...", "তুলনা লোড হচ্ছে...", "तुलना लोड हो रही है..."],
        ["Films", "চলচ্চিত্র", "फ़िल्में"],
        ["Watch the Puja", "পুজো দেখুন", "पूजा देखिए"],
        ["Moving images from the Roy Bari Durga Puja archive.", "রায় বাড়ি দুর্গাপুজোর সংগ্রহশালা থেকে চলমান ছবি।", "रॉय बाड़ी दुर्गा पूजा के अभिलेखागार से चलचित्र।"],
        ["Loading films...", "চলচ্চিত্র লোড হচ্ছে...", "फ़िल्में लोड हो रही हैं..."],
        ["Image viewer", "ছবি দর্শক", "तस्वीर दर्शक"],
        ["Video viewer", "ভিডিও দর্শক", "वीडियो दर्शक"],
        ["Close video", "ভিডিও বন্ধ করুন", "वीडियो बंद करें"],
        ["Roy Bari film", "রায় বাড়ির চলচ্চিত্র", "रॉय बाड़ी की फ़िल्म"],

        /* =====================================================
           TEMPLES
           ===================================================== */
        ["Related Temples | Roy Bari", "সম্পর্কিত মন্দির | রায় বাড়ি", "संबंधित मंदिर | रॉय बाड़ी"],
        ["Explore temples and sacred places connected with the cultural and devotional heritage of Bengal.",
         "বাংলার সাংস্কৃতিক ও ভক্তি ঐতিহ্যের সঙ্গে যুক্ত মন্দির ও পবিত্র স্থানগুলি দেখুন।",
         "बंगाल की सांस्कृतिक और भक्ति विरासत से जुड़े मंदिरों और पवित्र स्थलों को देखिए।"],
        ["Sacred Bengal", "পবিত্র বাংলা", "पवित्र बंगाल"],
        ["Temples,", "মন্দির,", "मंदिर,"],
        ["Faith & Heritage", "বিশ্বাস ও ঐতিহ্য", "आस्था और विरासत"],
        ["A collection of temples and sacred places that form part of Bengal's rich devotional, architectural, and cultural landscape.",
         "বাংলার সমৃদ্ধ ভক্তিমূলক, স্থাপত্য ও সাংস্কৃতিক পরিমণ্ডলের অংশ এমন মন্দির ও পবিত্র স্থানের সংকলন।",
         "बंगाल के समृद्ध भक्ति, स्थापत्य और सांस्कृतिक परिदृश्य का हिस्सा बने मंदिरों और पवित्र स्थलों का संग्रह।"],
        ["Beyond the Bari", "বাড়ির বাইরে", "बाड़ी से परे"],
        ["The tradition of Durga Puja exists within a much larger cultural landscape. Temples, pilgrimage centres, family traditions, architecture, music and rituals together form the living heritage of Bengal.",
         "দুর্গাপুজোর ঐতিহ্য এক বৃহত্তর সাংস্কৃতিক পরিমণ্ডলের মধ্যে বিরাজ করে। মন্দির, তীর্থস্থান, পারিবারিক প্রথা, স্থাপত্য, সংগীত ও আচার মিলেই বাংলার জীবন্ত ঐতিহ্য গড়ে ওঠে।",
         "दुर्गा पूजा की परंपरा एक कहीं बड़े सांस्कृतिक परिदृश्य के भीतर मौजूद है। मंदिर, तीर्थ स्थल, पारिवारिक परंपराएँ, स्थापत्य, संगीत और अनुष्ठान मिलकर बंगाल की जीवंत विरासत बनाते हैं।"],
        ["Loading sacred places...", "পবিত্র স্থানগুলি লোড হচ্ছে...", "पवित्र स्थल लोड हो रहे हैं..."],
        ["Unable to load temples", "মন্দিরগুলি লোড করা যায়নি", "मंदिर लोड नहीं हो सके"],
        ["Please try again later.", "অনুগ্রহ করে পরে আবার চেষ্টা করুন।", "कृपया बाद में पुनः प्रयास करें।"],
        ["No temples available", "কোনো মন্দির পাওয়া যায়নি", "कोई मंदिर उपलब्ध नहीं"],
        ["No active temple records have been added yet.", "এখনও কোনো সক্রিয় মন্দিরের তথ্য যোগ করা হয়নি।", "अभी तक कोई सक्रिय मंदिर रिकॉर्ड नहीं जोड़ा गया है।"],
        ["A Shared Heritage", "এক ভাগ করা ঐতিহ্য", "एक साझा विरासत"],
        ["A Living Cultural Landscape", "এক জীবন্ত সাংস্কৃতিক পরিমণ্ডল", "एक जीवंत सांस्कृतिक परिदृश्य"],
        ["Bengal's heritage is preserved not only in temples, but also in family homes, festivals, craftsmanship, rituals, photographs and memories passed from one generation to another.",
         "বাংলার ঐতিহ্য শুধু মন্দিরেই নয়, পারিবারিক বাড়ি, উৎসব, কারুশিল্প, আচার, ছবি এবং প্রজন্ম থেকে প্রজন্মে বয়ে চলা স্মৃতিতেও সংরক্ষিত।",
         "बंगाल की विरासत केवल मंदिरों में ही नहीं, बल्कि पारिवारिक घरों, उत्सवों, कारीगरी, अनुष्ठानों, तस्वीरों और पीढ़ी-दर-पीढ़ी चली आ रही यादों में भी सुरक्षित है।"],
        ["Discover Our Durga Puja", "আমাদের দুর্গাপুজোকে জানুন", "हमारी दुर्गा पूजा को जानिए"],

        /* =====================================================
           VISIT
           ===================================================== */
        ["Visit | Roy Bari Durga Puja", "দর্শন | রায় বাড়ি দুর্গাপুজো", "दर्शन | रॉय बाड़ी दुर्गा पूजा"],
        ["Location, directions, map, parking information, and visitor guidelines for the Roy Bari Durga Puja.",
         "রায় বাড়ি দুর্গাপুজোর অবস্থান, দিকনির্দেশ, মানচিত্র, পার্কিংয়ের তথ্য এবং দর্শনার্থীদের নির্দেশিকা।",
         "रॉय बाड़ी दुर्गा पूजा का स्थान, दिशा-निर्देश, नक्शा, पार्किंग की जानकारी और आगंतुकों के लिए दिशानिर्देश।"],
        ["Plan Your Visit", "আপনার দর্শনের পরিকল্পনা করুন", "अपनी यात्रा की योजना बनाइए"],
        ["Come to the Courtyard", "উঠোনে আসুন", "आँगन में आइए"],
        ["Find the Roy Bari, plan your route, and learn a few things to know before visiting the family home and Puja courtyard.",
         "রায় বাড়ি খুঁজে নিন, পথের পরিকল্পনা করুন এবং পারিবারিক বাড়ি ও পুজোর উঠোনে আসার আগে কিছু জরুরি কথা জেনে নিন।",
         "रॉय बाड़ी खोजिए, अपने मार्ग की योजना बनाइए और पारिवारिक घर तथा पूजा के आँगन में आने से पहले कुछ ज़रूरी बातें जान लीजिए।"],
        ["Where to Find Us", "আমাদের কোথায় পাবেন", "हमें कहाँ पाएँगे"],
        ["Nearest Rail", "নিকটতম রেলস্টেশন", "निकटतम रेलवे स्टेशन"],
        ["Alternative Rail", "বিকল্প রেলস্টেশন", "वैकल्पिक रेलवे स्टेशन"],
        ["Parking", "পার্কিং", "पार्किंग"],
        ["Map", "মানচিত্র", "नक्शा"],
        ["Getting Here", "এখানে পৌঁছানো", "यहाँ कैसे पहुँचें"],
        ["Roy Bari location map", "রায় বাড়ির অবস্থানের মানচিত্র", "रॉय बाड़ी के स्थान का नक्शा"],
        ["A Few Things to Know Before You Come", "আসার আগে কয়েকটি জরুরি কথা", "आने से पहले जानने योग्य कुछ बातें"],
        ["The Roy Bari is a family home as well as a place of worship. Please help us preserve the atmosphere, privacy, and traditions of the Puja.",
         "রায় বাড়ি একটি পারিবারিক বাসস্থান এবং একই সঙ্গে উপাসনার স্থান। পুজোর পরিবেশ, গোপনীয়তা ও ঐতিহ্য রক্ষায় অনুগ্রহ করে আমাদের সাহায্য করুন।",
         "रॉय बाड़ी एक पारिवारिक घर होने के साथ-साथ उपासना स्थल भी है। कृपया पूजा के वातावरण, निजता और परंपराओं को बनाए रखने में हमारी सहायता करें।"],
        ["Loading visitor guide...", "দর্শনার্থী নির্দেশিকা লোড হচ্ছে...", "आगंतुक मार्गदर्शिका लोड हो रही है..."],
        ["See the Puja Events", "পুজোর অনুষ্ঠানগুলি দেখুন", "पूजा के कार्यक्रम देखें"],
        ["All Puja dates, rituals, Directions, gatherings, and upcoming events are maintained on the Events page.",
         "পুজোর সব তারিখ, আচার, দিকনির্দেশ, সমাবেশ এবং আসন্ন অনুষ্ঠান অনুষ্ঠান পাতায় রাখা হয়েছে।",
         "पूजा की सभी तिथियाँ, अनुष्ठान, दिशा-निर्देश, समागम और आगामी कार्यक्रम कार्यक्रम पृष्ठ पर उपलब्ध हैं।"],
        ["View All Events", "সব অনুষ্ঠান দেখুন", "सभी कार्यक्रम देखें"],
        ["Need More Information?", "আরও তথ্য দরকার?", "और जानकारी चाहिए?"],
        ["Planning a Visit?", "আসার পরিকল্পনা করছেন?", "यात्रा की योजना बना रहे हैं?"],
        ["For questions about visiting, accessibility, photography, or special arrangements, please contact the family.",
         "দর্শন, প্রবেশগম্যতা, ফটোগ্রাফি বা বিশেষ ব্যবস্থা সংক্রান্ত প্রশ্নের জন্য অনুগ্রহ করে পরিবারের সঙ্গে যোগাযোগ করুন।",
         "दर्शन, सुगम्यता, फ़ोटोग्राफ़ी या विशेष व्यवस्थाओं के प्रश्नों के लिए कृपया परिवार से संपर्क करें।"],

        /* ---- Lightbox ---- */
        ["Full size image", "পূর্ণ আকারের ছবি", "पूर्ण आकार की तस्वीर"],
        ["Close image", "ছবি বন্ধ করুন", "तस्वीर बंद करें"],
        ["Previous image", "আগের ছবি", "पिछली तस्वीर"],
        ["Next image", "পরের ছবি", "अगली तस्वीर"]
    ];

    /* ---------------- Internals ---------------- */
    var norm = function (s) { return String(s).replace(/\s+/g, " ").trim(); };
    var MAP = { bn: {}, hi: {} };
    DICT.forEach(function (row) {
        var k = norm(row[0]);
        MAP.bn[k] = row[1];
        MAP.hi[k] = row[2];
    });

    var lang = "en";
    try {
        var saved = localStorage.getItem("site-lang");
        if (saved && LANGS[saved]) lang = saved;
    } catch (e) {}

    var textOrig = new WeakMap();   // text node -> original text
    var attrOrig = new WeakMap();   // element -> { attr: original }
    var observer = null;

    function translateText(node) {
        var orig = textOrig.get(node);
        if (orig === undefined) {
            var k = norm(node.nodeValue);
            if (!k || !(k in MAP.bn)) return;
            orig = node.nodeValue;
            textOrig.set(node, orig);
        }
        var out = orig;
        if (lang !== "en") {
            var t = MAP[lang][norm(orig)];
            if (t) {
                out = (orig.match(/^\s*/)[0]) + t + (orig.match(/\s*$/)[0]);
            }
        }
        if (node.nodeValue !== out) node.nodeValue = out;
    }

    function translateAttrs(el) {
        for (var i = 0; i < ATTRS.length; i++) {
            var a = ATTRS[i];
            if (!el.hasAttribute || !el.hasAttribute(a)) continue;
            var store = attrOrig.get(el);
            if (!store) { store = {}; attrOrig.set(el, store); }
            if (store[a] === undefined) {
                var k = norm(el.getAttribute(a));
                if (!(k in MAP.bn)) continue;
                store[a] = el.getAttribute(a);
            }
            var o = store[a];
            var v = lang === "en" ? o : (MAP[lang][norm(o)] || o);
            if (el.getAttribute(a) !== v) el.setAttribute(a, v);
        }
    }

    function skip(el) {
        return !el || /^(SCRIPT|STYLE|NOSCRIPT|TEXTAREA)$/.test(el.nodeName) ||
            (el.closest && el.closest("[data-no-i18n]"));
    }

    function translateTree(root) {
        if (!root) return;
        if (root.nodeType === 3) {
            if (!skip(root.parentNode)) translateText(root);
            return;
        }
        if (root.nodeType !== 1 || skip(root)) return;
        translateAttrs(root);
        var all = root.querySelectorAll("*");
        for (var i = 0; i < all.length; i++) translateAttrs(all[i]);
        var w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, null);
        var n;
        while ((n = w.nextNode())) {
            if (!skip(n.parentNode)) translateText(n);
        }
    }

    var titleOrig = null, descOrig = null;
    function translateHead() {
        if (titleOrig === null) titleOrig = document.title;
        var tt = lang === "en" ? null : MAP[lang][norm(titleOrig)];
        document.title = tt || titleOrig;

        var m = document.querySelector('meta[name="description"]');
        if (m) {
            if (descOrig === null) descOrig = m.getAttribute("content") || "";
            var dt = lang === "en" ? null : MAP[lang][norm(descOrig)];
            m.setAttribute("content", dt || descOrig);
        }
    }

    function apply() {
        document.documentElement.setAttribute("lang", lang);
        translateHead();
        if (document.body) translateTree(document.body);
        var sel = document.getElementById("lang-switcher");
        if (sel && sel.value !== lang) sel.value = lang;
    }

    function setLang(l) {
        if (!LANGS[l] || l === lang) return;
        lang = l;
        try { localStorage.setItem("site-lang", l); } catch (e) {}
        apply();
        document.dispatchEvent(new CustomEvent("sitelanguagechange", { detail: { lang: l } }));
    }

    function pick(obj, field) {
        if (!obj) return "";
        if (lang !== "en" && obj[field + "_" + lang]) return obj[field + "_" + lang];
        return obj[field] || "";
    }

    function injectStyles() {
        var css =
            ".lang-switcher{margin-left:14px;padding:6px 8px;border:1px solid #b7833d;border-radius:3px;" +
            "background:transparent;color:inherit;font:inherit;font-size:13px;cursor:pointer}" +
            ".lang-switcher option{color:#241b15;background:#fff}" +
            ".lang-switcher:focus-visible{outline:3px solid #d5a65c;outline-offset:2px}" +
            'html[lang="bn"] *,html[lang="hi"] *{letter-spacing:normal !important}' +
            'html[lang="bn"] body{font-family:"Noto Serif Bengali","Nirmala UI","Vrinda",Georgia,serif}' +
            'html[lang="hi"] body{font-family:"Noto Serif Devanagari","Nirmala UI","Mangal",Georgia,serif}';
        var s = document.createElement("style");
        s.textContent = css;
        document.head.appendChild(s);
    }

    function buildSwitcher() {
        if (document.getElementById("lang-switcher")) return;
        var sel = document.createElement("select");
        sel.id = "lang-switcher";
        sel.className = "lang-switcher";
        sel.setAttribute("aria-label", "Language");
        sel.setAttribute("data-no-i18n-label", "");
        Object.keys(LANGS).forEach(function (code) {
            var o = document.createElement("option");
            o.value = code;
            o.textContent = LANGS[code];
            sel.appendChild(o);
        });
        sel.value = lang;
        sel.addEventListener("change", function () { setLang(sel.value); });

        var nav = document.querySelector(".site-header .nav") || document.querySelector(".nav");
        if (nav) nav.appendChild(sel); else document.body.insertBefore(sel, document.body.firstChild);
    }

    function init() {
        injectStyles();
        buildSwitcher();
        apply();

        observer = new MutationObserver(function (muts) {
            if (lang === "en") return;
            muts.forEach(function (m) {
                m.addedNodes.forEach(function (n) { translateTree(n); });
            });
        });
        observer.observe(document.body, { childList: true, subtree: true });
    }

    window.SiteI18n = {
        get lang() { return lang; },
        set: setLang,
        pick: pick,
        languages: LANGS,
        t: function (en) { return lang === "en" ? en : (MAP[lang][norm(en)] || en); }
    };

    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", init);
    } else {
        init();
    }
})();