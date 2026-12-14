const LEVELS = [
  { id: 0, key: "guest",   label: "GUEST",   prompt: "guest@eyeos:~$",   color: "#94a3b8" },
  { id: 1, key: "admin",   label: "ADMIN",   prompt: "admin@eyeos:~$",   color: "#38bdf8" },
  { id: 2, key: "entity",  label: "ENTITY",  prompt: "entity@eyeos:~#",  color: "#34d399" },
  { id: 3, key: "fallen",  label: "FALLEN",  prompt: "fallen@eyeos:~#",  color: "#f87171" },
  { id: 4, key: "watcher", label: "WATCHER", prompt: "watcher@eyeos:~#", color: "#facc15" },
  { id: 5, key: "theeye",  label: "THEEYE",  prompt: "THEEYE@VOID:~#",   color: "#e879f9" }
];

const BASE_NOTE_COMMANDS = ["help", "levels", "vhs", "clear", "reset"];

const TWITCH_CHANNELS = [
  { channel: "woid_96", label: "Woid_96" },
  { channel: "zvanie_z", label: "zvanie_Z" },
  { channel: "len1nfromthemavsoley", label: "lenin_lenin" }
];

const FOLDER_TYPES = {
  text:  { title: "Тексты", icon: "📁" },
  video: { title: "Видео",  icon: "🎬" },
  audio: { title: "Музыка", icon: "🎵" },
  image: { title: "Фото",   icon: "🖼️" }
};

// Добавляйте сюда любые файлы — они автоматически распределятся по папкам
const FILES_REGISTRY = [
  { id: "f1", name: "welcome.txt", type: "text", minLevel: 0, content: "Добро пожаловать в EyeOS. Ищи подсказки на столе и в терминале." },
  { id: "f2", name: "statuystan_log.txt", type: "text", minLevel: 1, content: "Координаты бункера: -34 -6 996. Включи VHS на листке." },
  { id: "f3", name: "cam_1997.mp4", type: "video", minLevel: 2, youtubeId: "" },
  { id: "f4", name: "signal_theme.mp3", type: "audio", minLevel: 0, src: "" },
  { id: "f5", name: "eye_scan.png", type: "image", minLevel: 1, src: "" }
  { id: "z1", name: "ПРОСЬБА.mp3",        type: "audio", minLevel: 0, src: "assets/prosba.mp3" },
  { id: "z2", name: "ЗНАКОМОЕМЕСТО.png",  type: "image", minLevel: 0, src: "assets/znakomoe_mesto.png" },
  { id: "z3", name: "ХОЛОД.png",          type: "image", minLevel: 0, src: "assets/holod.png" },
  { id: "z4", name: "УТЕРЯННЫЙ.mp4",      type: "video", minLevel: 0, src: "assets/uteryanniy.mp4" }
];

const PUZZLE_CONFIG = {
  storageKey: "eyeos_arg_v4",
  level2Morse: "..-. .-. --- --.. . -. .-- --- .-. .-.. -..",
  levelHashes: [
    { level: 3, hash: "5e884898da28047151d0e56f8dc6292773603d0d6aabbdd62a11ef721d1542d8" },
    { level: 4, hash: "2cf24dba5fb0a30e26e83b2ac5b9e29e1b161e5c1fa7425e73043362938b9824" },
    { level: 5, hash: "8d969eef6ecad3c29a3a629280e686cf0c3f5d5a86aff3ca12020c923adc6c92" }
  ]
};