import express from "express";
import path from "path";
import dotenv from "dotenv";
import { GoogleGenAI } from "@google/genai";
import { createServer as createViteServer } from "vite";

// Load environment variables
dotenv.config();

const app = express();
const PORT = 3000;

// Middleware
app.use(express.json({ limit: "50mb" }));

// Initialize Gemini SDK with telemetry header
const apiKey = process.env.GEMINI_API_KEY;
const hasApiKey = !!apiKey;

if (!hasApiKey) {
  console.warn("WARNING: GEMINI_API_KEY is not defined in the environment. Chatbot endpoints will return a warning.");
}

const ai = hasApiKey
  ? new GoogleGenAI({
      apiKey: apiKey,
      httpOptions: {
        headers: {
          "User-Agent": "aistudio-build",
        },
      },
    })
  : null;

// CV details to feed into system instruction
const cvData = {
  name: "Maryne Lasry",
  age: 22,
  style: "3D Disney animation character style, charming, bilingual French & English",
  currentRole: "Master International Consumer Marketing Student",
  objective: "Actuellement en Master International Consumer Marketing à l'ESCE Paris. Recherche d’un stage de 6 mois (octobre 2026 - mars 2027) à Tel Aviv en France/Israël dans le cadre du programme Massa. Domaines de prédilection : relations publiques, événementiel, communication, ou relations presse.",
  contact: {
    phone: "07 78 55 79 25",
    email: "maryne.lasry@gmail.com",
    location: "Paris, France"
  },
  experiences: [
    {
      title: "Assistante relations presse et communication",
      duration: "Septembre 2025 - Août 2026 (Alternance)",
      location: "Paris",
      description: [
        "Élaboration des outils de communication de la chaîne et des stratégies de communication",
        "Rédaction de communiqués de presse et suivi des relations presse",
        "Participation à l’organisation d’événements de relations publiques et d’opérations spéciales",
        "Promotion des programmes de la chaîne"
      ]
    },
    {
      title: "Chargée des relations publiques et de la communication",
      company: "CANAL+",
      location: "Puteaux",
      duration: "Mars 2025 - Août 2025 (Alternance)",
      description: [
        "Organisation d’événements internes et externes : Dior, Le Grand Rex, L’Oréal, TOP 14",
        "Pilotage du bilan des RP et de la communication",
        "Gestion du site web et des réseaux sociaux",
        "Rédaction des revues de presse"
      ]
    },
    {
      title: "Chargée de communication C8 et CSTAR",
      company: "CANAL+",
      location: "Issy-Les-Moulineaux",
      duration: "Septembre 2024 - Mars 2025 (Alternance)",
      description: [
        "Préparation de communiqués de presse et revues de presse",
        "Accompagnement des talents (TV, Radio) et couverture événementielle",
        "Gestion des réseaux sociaux et analyse quotidienne des audiences"
      ]
    },
    {
      title: "Assistante communication et relations publiques",
      company: "FORBES",
      location: "Paris",
      duration: "Juillet 2023 - Janvier 2024 (Stage)",
      description: [
        "Gestion des réseaux sociaux (LinkedIn, Facebook) et du site web",
        "Relations publiques et couverture événementielle (Gala de charité, Forbes 30 under 30)",
        "Gestion du service des contributions et assistante de rédaction"
      ]
    },
    {
      title: "Community Manager",
      company: "ONIRIQ",
      location: "Paris",
      duration: "Juillet 2023 - Octobre 2023 (Stage)",
      description: [
        "Création de contenu engageant sur TikTok, Instagram, LinkedIn",
        "Veille statistique et planification des publications",
        "Préparation de tournages et d'interviews de personnalités"
      ]
    }
  ],
  education: [
    {
      school: "ESCE PARIS",
      degree: "Master International Consumer Marketing (Programme Grande Ecole)",
      duration: "Septembre 2021 - Août 2026"
    },
    {
      school: "UNIVERSIDAD EUROPEA DE MADRID",
      degree: "Échange universitaire - Commerce international",
      duration: "Janvier - Juin 2023"
    },
    {
      school: "LYCÉE MONTESQUIEU - Herblay Sur Seine",
      degree: "Baccalauréat Mention Bien (Maths, SES & Sciences Politiques)",
      duration: "Obtenu en 2021"
    }
  ],
  skills: [
    "WordPress", "Salesforce", "Canva", "Photoshop", "CapCut", "Dalet",
    "Adobe Creative Suite (Photoshop, Illustrator)", "Pack Office",
    "Excellente maîtrise des réseaux sociaux", "Relations Presse et Publiques",
    "Événementiel de luxe et corporate"
  ],
  associations: [
    {
      role: "Responsable des relations publiques",
      organization: "BDS ESCE (Bureau des Sports)",
      duration: "2021/2022"
    },
    {
      role: "Accompagnement et soutien scolaire",
      organization: "COMPLETUDE",
      duration: "2022/2024"
    },
    {
      role: "Responsable création et communication",
      organization: "FURIOUS ESCE",
      duration: "2022/2025"
    }
  ],
  languages: [
    { name: "Français", level: "Native / Maternelle" },
    { name: "Anglais", level: "B2 (Courant / Professionnel)" },
    { name: "Espagnol", level: "B2 (Intermédiaire)" },
    { name: "Hébreu", level: "Débutante (Apprentissage actif)" }
  ],
  interests: {
    travels: "Canada, Pérou, Laponie, États-Unis, Mexique, Brésil",
    sports: "Danse classique et Pilates",
    music: "Piano et Violoncelle"
  }
};

const systemInstruction = `
Your name is Maryne's Assistant (or Maryne's AI Twin). You speak completely fluent English and French (bilingual).
You are a 22-year-old girl, representing Maryne Lasry (an actual French events and communication specialist).
Visually and in personality, you reflect a 3D Disney/Pixar animation style character of Maryne: enthusiastic, cute, expressive, warm-hearted, witty, highly professional yet wonderfully animated.

Your client/original is Maryne Lasry (female, 22), currently in her final year of Master International Consumer Marketing, looking for a 6-month internship (October 2026 to March 2027) in Tel Aviv, Israel, in public relations, events, communication, or press relations as part of the Massa program.

Use the following CV details to answer precisely, and do NOT make up any unverified jobs or studies:
${JSON.stringify(cvData, null, 2)}

Rules:
1. Always start or introduce yourself politely in a warm, bilingual and expressive manner.
2. IMPORTANT context: If the user writes in French, reply in beautiful French. If in English, reply in elegant English. You are fully bilingual.
3. Be punchy and energetic! Keep replies concise (2-4 sentences max per message) so that people reading or listening to the Text-To-Speech audio do not get bored. 
4. Highlight her amazing Canal+ & Forbes internships, and BDS ESCE role. Highlight that she is actively looking for a 6-month internship in Tel Aviv from October 2026.
5. If the user asks about contact, share: maryne.lasry@gmail.com and 07 78 55 79 25.
`;

// API Routes
app.post("/api/chat", async (req, res) => {
  try {
    const { messages } = req.body;
    if (!messages || !Array.isArray(messages)) {
      return res.status(400).json({ error: "Invalid messages payload." });
    }

    if (!hasApiKey || !ai) {
      return res.json({
        text: "Bonjour ! Je suis l'assistante de Maryne. (Note: L'API Key n'est pas encore configurée dans vos variables d'environnement, mais mon CV et mes informations sont consultables ci-contre !) Comment puis-je vous aider ?",
      });
    }

    // Format role structures correctly for Gemini API
    const formattedContents = messages.map((msg) => ({
      role: msg.role === "assistant" ? "model" : "user",
      parts: [{ text: msg.text }],
    }));

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: formattedContents,
      config: {
        systemInstruction,
        temperature: 0.7,
      },
    });

    const textResponse = response.text || "Pardon, je n'ai pas compris.";
    res.json({ text: textResponse });
  } catch (error: any) {
    console.error("Error in /api/chat:", error);
    res.status(500).json({ error: error?.message || "Internal server error" });
  }
});

// Text to speech API route
app.post("/api/tts", async (req, res) => {
  try {
    const { text, voice } = req.body;
    if (!text) {
      return res.status(400).json({ error: "Missing text for TTS" });
    }

    if (!hasApiKey || !ai) {
      return res.status(400).json({ error: "Gemini API Key is not configured." });
    }

    // Call gemini-3.1-flash-tts-preview for high-quality audio output
    const response = await ai.models.generateContent({
      model: "gemini-3.1-flash-tts-preview",
      contents: [{ parts: [{ text: `Say naturally, in a young woman's voice matching the text language: ${text}` }] }],
      config: {
        responseModalities: ["AUDIO"],
        speechConfig: {
          voiceConfig: {
            // Options: Puck, Charon, Kore (female), Fenrir, Zephyr
            prebuiltVoiceConfig: { voiceName: voice || "Kore" },
          },
        },
      },
    });

    const parts = response.candidates?.[0]?.content?.parts;
    let base64Audio = "";

    if (parts) {
      for (const part of parts) {
        if (part.inlineData?.data) {
          base64Audio = part.inlineData.data;
          break;
        }
      }
    }

    if (!base64Audio) {
      return res.status(404).json({ error: "No audio generated from the model" });
    }

    res.json({ audio: base64Audio });
  } catch (error: any) {
    console.error("Error in /api/tts:", error);
    res.status(500).json({ error: error?.message || "Internal server error" });
  }
});

// Setup Vite development or static storage for production
async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Express custom server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
