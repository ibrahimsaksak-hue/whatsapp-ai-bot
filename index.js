const { Client, LocalAuth } = require('whatsapp-web.js');
const qrcode = require('qrcode-terminal');
const { GoogleGenerativeAI } = require('@google/generative-ai');
const express = require('express');

// 1. إعداد سيرفر ويب بسيط لكي تعمل الاستضافة ولا تغلق البوت
const app = express();
app.get('/', (req, res) => res.send('البوت يعمل بنجاح!'));
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Server is running on port ${PORT}`));

// 2. إعداد الذكاء الاصطناعي (Gemini)
const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

// 3. إعداد الواتساب
const client = new Client({
    authStrategy: new LocalAuth(),
    puppeteer: {
        args: ['--no-sandbox', '--disable-setuid-sandbox']
    }
});

client.on('qr', (qr) => {
    // هذا سيطبع كود QR في شاشة الاستضافة لتقوم بمسحه
    qrcode.generate(qr, { small: true });
    console.log('=== امسح كود الـ QR أعلاه بهاتفك ===');
});

client.on('ready', () => {
    console.log('تم الربط بنجاح! البوت جاهز الآن لاستقبال رسائلك.');
});

client.on('message', async msg => {
    // تجاهل رسائل المجموعات وحالات الواتساب
    if(msg.from.includes('@g.us') || msg.from === 'status@broadcast') return;

    try {
        // استقبال رسالتك وإرسالها لـ Gemini
        const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash" });
        const result = await model.generateContent(msg.body);
        const response = await result.response;
        
        // إرسال الإجابة لك على الواتساب
        msg.reply(response.text());
    } catch (error) {
        console.error(error);
        msg.reply('عذراً، حدث خطأ أثناء التفكير.. جرب مرة أخرى!');
    }
});

client.initialize();
