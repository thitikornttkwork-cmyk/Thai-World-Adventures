
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Canvas, useFrame } from '@react-three/fiber'
import { Text, Billboard, OrbitControls } from '@react-three/drei'
import * as THREE from 'three'
import { onlineConfigured, supabase } from './online'
import './App.css'

const SAVE_KEY = 'twa-save-v2'

const modes = [
  { id: 'listen', name: 'ฟังแล้วเลือก', icon: '🎧', desc: 'ฟังเสียงภาษาไทย' },
  { id: 'speak', name: 'ฝึกพูด', icon: '🗣️', desc: 'ฝึกพูดตาม' },
  { id: 'read', name: 'อ่านภาษาไทย', icon: '📖', desc: 'ฝึกอ่าน' },
  { id: 'write', name: 'ฝึกเขียน', icon: '✍️', desc: 'ฝึกเขียน' },
  { id: 'vocab', name: 'คำศัพท์', icon: '🧩', desc: 'เรียนคำศัพท์' },
  { id: 'sentence', name: 'สร้างประโยค', icon: '💬', desc: 'ฝึกเรียงประโยค' },
  { id: 'dialogue', name: 'บทสนทนา', icon: '👥', desc: 'ฝึกสนทนา' },
  { id: 'quiz', name: 'แบบทดสอบ', icon: '🏆', desc: 'ทดสอบความรู้' }
]

const places = [
  { id: 'school', name: 'โรงเรียน', en: 'SCHOOL', emoji: '🏫', color: '#e9c77d', pos: [-14, -13], npc: 'คุณครูมะลิ', role: 'ครู', intro: 'สวัสดีค่ะ วันนี้เรามาฝึกภาษาไทยกันนะคะ', tasks: [
    ['คำศัพท์ในห้องเรียน', 'คำว่า “กระดาน” ภาษาอังกฤษคืออะไร?', ['blackboard', 'window', 'pencil'], 'blackboard', 'กระดาน', 'gra-daan'],
    ['ฟังคำศัพท์', 'คำว่า “ดินสอ” แปลว่าอะไร?', ['pencil', 'book', 'chair'], 'pencil', 'ดินสอ', 'din-sǒr'],
    ['บทสนทนา', 'ถ้าครูถามว่า “เข้าใจไหม” ควรตอบอย่างไร', ['เข้าใจแล้วค่ะ', 'ราคาเท่าไหร่', 'หิวข้าว'], 'เข้าใจแล้วค่ะ', 'เข้าใจแล้ว', 'khâo-jai láew']
  ]},
  { id: 'tutor', name: 'ศูนย์ติวภาษาไทย', en: 'THAI TUTOR', emoji: '📚', color: '#b7a4df', pos: [0, -17], npc: 'ครูพิม', role: 'ติวเตอร์', intro: 'เลือกบทเรียนหรือโหมดฝึกได้เลยค่ะ', tasks: [
    ['ฝึกอ่าน', 'คำว่า “ยินดีต้อนรับ” ใช้เมื่อใด', ['เมื่อมีแขกมา', 'เมื่อลาก่อน', 'เมื่อขอโทษ'], 'เมื่อมีแขกมา', 'ยินดีต้อนรับ', 'yin-dii-dt้อน-ráp'],
    ['สร้างประโยค', 'เรียงคำให้เป็นประโยคที่ถูกต้อง', ['ฉันชอบเรียนภาษาไทย', 'ภาษาไทยชอบฉันเรียน', 'เรียนฉันไทยชอบภาษา'], 'ฉันชอบเรียนภาษาไทย', 'ฉันชอบเรียนภาษาไทย', 'chǎn chôrp riian phaa-sǎa thai']
  ]},
  { id: 'market', name: 'ตลาด', en: 'MARKET', emoji: '🛍️', color: '#e9a083', pos: [14, -13], npc: 'แม่ค้าสมใจ', role: 'แม่ค้า', intro: 'สวัสดีจ้า วันนี้รับอะไรดีจ๊ะ?', tasks: [
    ['ซื้อผลไม้', 'ถ้าจะถามราคาสินค้า ควรพูดว่าอะไร', ['ราคาเท่าไหร่', 'ไปโรงเรียนไหม', 'สบายดีไหม'], 'ราคาเท่าไหร่', 'ราคาเท่าไหร่', 'raa-khaa thâo-rài'],
    ['เลือกสินค้า', '“ลูกละยี่สิบบาท” หมายถึงอะไร', ['20 baht each', '2 baht total', 'free'], '20 baht each', 'ยี่สิบบาท', 'yii-sìp bàat'],
    ['บทสนทนาซื้อของ', 'เมื่อต้องการซื้อ ควรพูดว่าอะไร', ['เอาอันนี้หนึ่งอันค่ะ', 'ฉันปวดหัว', 'ยินดีที่ได้รู้จัก'], 'เอาอันนี้หนึ่งอันค่ะ', 'เอาอันนี้หนึ่งอันค่ะ', 'ao an-níi nùeng an khâ']
  ]},
  { id: 'restaurant', name: 'ร้านอาหาร', en: 'RESTAURANT', emoji: '🍜', color: '#d98b83', pos: [-14, 13], npc: 'พี่ต้น', role: 'พนักงาน', intro: 'ยินดีต้อนรับครับ รับอะไรดีครับ?', tasks: [
    ['สั่งอาหาร', 'ถ้าไม่กินเผ็ดควรพูดว่าอะไร', ['ไม่เผ็ด', 'เผ็ดมาก', 'ไม่หิว'], 'ไม่เผ็ด', 'ไม่เผ็ด', 'mâi phèt'],
    ['คำศัพท์อาหาร', '“น้ำเปล่า” หมายถึงอะไร', ['water', 'rice', 'milk'], 'water', 'น้ำเปล่า', 'náam-plàao']
  ]},
  { id: 'hospital', name: 'โรงพยาบาล', en: 'HOSPITAL', emoji: '🏥', color: '#91c9bd', pos: [14, 13], npc: 'คุณหมออรุณ', role: 'หมอ', intro: 'สวัสดีครับ วันนี้มีอาการอะไรครับ?', tasks: [
    ['บอกอาการ', '“ฉันปวดหัว” หมายถึงอะไร', ['I have a headache', 'I am hungry', 'I am happy'], 'I have a headache', 'ปวดหัว', 'pùat hǔa'],
    ['คำศัพท์ร่างกาย', 'คำว่า “แขน” ภาษาอังกฤษคืออะไร', ['arm', 'leg', 'head'], 'arm', 'แขน', 'khǎen']
  ]},
  { id: 'airport', name: 'สนามบิน', en: 'AIRPORT', emoji: '✈️', color: '#91b8dc', pos: [0, 18], npc: 'เจ้าหน้าที่นิด', role: 'เจ้าหน้าที่', intro: 'ยินดีต้อนรับค่ะ ต้องการไปที่ไหนคะ?', tasks: [
    ['ถามทาง', 'ถ้าต้องการถามประตูขึ้นเครื่องควรพูดว่าอะไร', ['ประตูขึ้นเครื่องอยู่ที่ไหน', 'วันนี้กินอะไร', 'คุณชื่ออะไร'], 'ประตูขึ้นเครื่องอยู่ที่ไหน', 'ประตูขึ้นเครื่อง', 'bprà-dtuu khʉ̂n-khrʉ̂ang'],
    ['ฟังประกาศ', '“เที่ยวบิน” ภาษาอังกฤษคืออะไร', ['flight', 'ticket', 'passport'], 'flight', 'เที่ยวบิน', 'thîao-bin']
  ]},
  { id: 'temple', name: 'วัดและชุมชน', en: 'TEMPLE & COMMUNITY', emoji: '🛕', color: '#d9b77c', pos: [-23, 0], npc: 'คุณลุงประเสริฐ', role: 'คนในชุมชน', intro: 'สวัสดี ยินดีต้อนรับสู่ชุมชนของเรา', tasks: [
    ['มารยาทไทย', 'เมื่อต้องการทักทายอย่างสุภาพควรทำอย่างไร', ['ไหว้', 'ตะโกน', 'เดินหนี'], 'ไหว้', 'สวัสดี', 'sà-wàt-dii'],
    ['คำสุภาพ', 'คำลงท้ายสุภาพสำหรับผู้หญิงคืออะไร', ['ค่ะ', 'ครับ', 'จ้ะ'], 'ค่ะ', 'ค่ะ', 'khâ']
  ]},
  { id: 'fortune', name: 'ซุ้มหมอดู', en: 'FORTUNE TELLER', emoji: '🔮', color: '#7662a8', pos: [0, 0], npc: 'แม่หมอดาว', role: 'หมอดู', intro: 'ยินดีต้อนรับจ้ะ เลือกไพ่คำศัพท์ แล้วมาฝึกภาษาไทยกันนะ', tasks: [
    ['คำทำนายวันนี้', 'คำว่า “โชคดี” มีความหมายตรงกับข้อใด?', ['good luck', 'good night', 'good food'], 'good luck', 'โชคดี', 'chôok-dii'],
    ['ไพ่คำศัพท์', 'ถ้าจะบอกว่า “วันนี้ฉันมีความสุข” ควรเลือกคำใด?', ['มีความสุข', 'เหนื่อยมาก', 'หิวข้าว'], 'มีความสุข', 'มีความสุข', 'mii khwaam-sùk'],
    ['ประโยคอนาคต', 'ประโยคใดพูดถึงอนาคต?', ['พรุ่งนี้ฉันจะอ่านหนังสือ', 'เมื่อวานฉันอ่านหนังสือ', 'ตอนนี้ฉันอ่านหนังสือ'], 'พรุ่งนี้ฉันจะอ่านหนังสือ', 'พรุ่งนี้', 'phrûng-níi']
  ]},
  { id: 'station', name: 'สถานีรถและท่องเที่ยว', en: 'TRAVEL HUB', emoji: '🚉', color: '#9bb7a4', pos: [23, 0], npc: 'พี่ก้อง', role: 'เจ้าหน้าที่', intro: 'กำลังจะเดินทางไปไหนครับ?', tasks: [
    ['ซื้อตั๋ว', 'ถ้าต้องการซื้อตั๋วควรพูดว่าอะไร', ['ขอตั๋วหนึ่งใบครับ', 'ฉันชอบสีฟ้า', 'ปวดท้อง'], 'ขอตั๋วหนึ่งใบครับ', 'ตั๋ว', 'dtǔa'],
    ['ถามเวลา', '“รถออกกี่โมง” ใช้ถามเรื่องอะไร', ['เวลาเดินทาง', 'ราคาอาหาร', 'ชื่อคน'], 'เวลาเดินทาง', 'รถออกกี่โมง', 'rót òok gìi moong']
  ]}
]


const placeVocabulary = {
  school: ['โรงเรียน','ครู','นักเรียน','ห้องเรียน','กระดาน','ดินสอ','ปากกา','สมุด','หนังสือ','กระเป๋า'],
  tutor: ['ภาษาไทย','บทเรียน','คำศัพท์','ประโยค','การบ้าน','แบบฝึกหัด','คำถาม','คำตอบ','อ่าน','เขียน'],
  market: ['ตลาด','แม่ค้า','ลูกค้า','ผัก','ผลไม้','ตะกร้า','ราคา','เงินสด','ถุง','ตาชั่ง'],
  restaurant: ['ร้านอาหาร','เมนู','ข้าว','ก๋วยเตี๋ยว','น้ำเปล่า','ช้อน','ส้อม','จาน','แก้ว','อร่อย'],
  hospital: ['โรงพยาบาล','หมอ','พยาบาล','คนไข้','ยา','ยาแก้ปวด','ไข้','ปวดหัว','ห้องฉุกเฉิน','รถพยาบาล'],
  airport: ['สนามบิน','เครื่องบิน','ตั๋ว','หนังสือเดินทาง','กระเป๋าเดินทาง','เที่ยวบิน','ประตูขึ้นเครื่อง','ผู้โดยสาร','เช็กอิน','สัมภาระ'],
  temple: ['วัด','พระ','พระสงฆ์','ศาลา','โบสถ์','ธูป','เทียน','ดอกไม้','ทำบุญ','ไหว้'],
  fortune: ['หมอดู','ไพ่','ดวงชะตา','โชคดี','ความรัก','การงาน','อนาคต','คำทำนาย','ความสุข','คำแนะนำ'],
  station: ['สถานี','รถไฟ','รถโดยสาร','ตั๋ว','ชานชาลา','ตารางเวลา','ผู้โดยสาร','กระเป๋า','แผนที่','ท่องเที่ยว']
}

const vocabularyCategories = {
  numbers: { title: 'ตัวเลข ๑–๑๐', words: ['หนึ่ง','สอง','สาม','สี่','ห้า','หก','เจ็ด','แปด','เก้า','สิบ'] },
  fruits: { title: 'ผลไม้', words: ['มะม่วง','กล้วย','มะพร้าว','ส้ม','แตงโม','มะละกอ','สับปะรด','องุ่น','ฝรั่ง','ลำไย'] },
  colors: { title: 'สีต่าง ๆ', words: ['สีแดง','สีเหลือง','สีน้ำเงิน','สีเขียว','สีส้ม','สีม่วง','สีชมพู','สีดำ','สีขาว','สีน้ำตาล'] },
  animals: { title: 'สัตว์', words: ['แมว','สุนัข','ช้าง','ม้า','วัว','ควาย','ไก่','เป็ด','ปลา','นก'] },
  food: { title: 'อาหาร', words: ['ข้าวผัด','ก๋วยเตี๋ยว','ต้มยำ','ผัดไทย','ส้มตำ','แกงเขียวหวาน','ไข่เจียว','ข้าวต้ม','หมูปิ้ง','ขนม'] },
  family: { title: 'ครอบครัว', words: ['พ่อ','แม่','พี่ชาย','พี่สาว','น้องชาย','น้องสาว','ปู่','ย่า','ตา','ยาย'] },
  body: { title: 'ร่างกาย', words: ['ศีรษะ','ผม','ตา','หู','จมูก','ปาก','มือ','แขน','ขา','เท้า'] },
  transport: { title: 'ยานพาหนะ', words: ['รถยนต์','รถเมล์','รถไฟ','รถจักรยาน','รถจักรยานยนต์','เครื่องบิน','เรือ','แท็กซี่','รถตู้','รถบรรทุก'] },
  greetings: { title: 'คำทักทาย', words: ['สวัสดี','ขอบคุณ','ขอโทษ','ลาก่อน','ยินดีต้อนรับ','สบายดีไหม','ยินดีที่ได้รู้จัก','ไม่เป็นไร','เชิญ','โชคดี'] },
  daily: { title: 'กิจวัตรประจำวัน', words: ['ตื่นนอน','แปรงฟัน','อาบน้ำ','แต่งตัว','กินข้าว','ไปเรียน','ทำงาน','อ่านหนังสือ','ออกกำลังกาย','เข้านอน'] }
}

const vocabularyEnglish = {
  school: ['school','teacher','student','classroom','blackboard','pencil','pen','notebook','book','bag'],
  tutor: ['Thai language','lesson','vocabulary','sentence','homework','exercise','question','answer','read','write'],
  market: ['market','vendor','customer','vegetables','fruit','basket','price','cash','bag','scale'],
  restaurant: ['restaurant','menu','rice','noodles','drinking water','spoon','fork','plate','glass','delicious'],
  hospital: ['hospital','doctor','nurse','patient','medicine','painkiller','fever','headache','emergency room','ambulance'],
  airport: ['airport','airplane','ticket','passport','suitcase','flight','boarding gate','passenger','check-in','luggage'],
  temple: ['temple','monk','Buddhist monk','pavilion','ordination hall','incense','candle','flower','make merit','wai'],
  fortune: ['fortune teller','cards','destiny','good luck','love','career','future','prediction','happiness','advice'],
  station: ['station','train','bus','ticket','platform','timetable','passenger','bag','map','travel']
}

const phrases = [
  'สวัสดีครับ', 'สวัสดีค่ะ', 'ขอบคุณครับ', 'ขอบคุณค่ะ',
  'ขอโทษครับ', 'ขอโทษค่ะ', 'ไม่เป็นไร', 'ช่วยด้วยครับ',
  'พูดช้า ๆ ได้ไหม', 'พูดอีกครั้งได้ไหม', 'ฉันไม่เข้าใจ',
  'เข้าใจแล้วครับ', 'ราคาเท่าไหร่', 'ห้องน้ำอยู่ที่ไหน',
  'ลาก่อนครับ', 'ลาก่อนค่ะ'
]

const gestures = [
  { name: 'โบกมือ', icon: '👋', action: 'wave' },
  { name: 'ไหว้', icon: '🙏', action: 'wai' },
  { name: 'ชี้ทาง', icon: '👉', action: 'point' },
  { name: 'เต้น', icon: '💃', action: 'dance' }
]

const hairColors = {
  brown: '#70452f', black: '#292638', pink: '#dc8ba9',
  silver: '#c4c8d4', blue: '#557db9', purple: '#8062a9',
  blonde: '#e8c56e'
}
const clothes = {
  blue: '#5d91d6', pink: '#e58eaf', mint: '#69b9a6',
  purple: '#9b83cb', yellow: '#e9bd5c', red: '#d66e70',
  white: '#f5eee2'
}
const skinColors = {
  light: '#f5c9a9', warm: '#d99b75', tan: '#b97855', deep: '#8c5945'
}

const hairstyles = [
  { id: 'long', name: 'ผมยาวตรง', icon: '💇‍♀️', suitable: 'both' },
  { id: 'bob', name: 'ผมบ๊อบ', icon: '👩', suitable: 'both' },
  { id: 'ponytail', name: 'หางม้า', icon: '🐎', suitable: 'girl' },
  { id: 'twin', name: 'ผมแกละ', icon: '🎀', suitable: 'girl' },
  { id: 'bangs', name: 'หน้าม้า', icon: '🌸', suitable: 'both' },
  { id: 'wavy', name: 'ผมหยักศก', icon: '〰️', suitable: 'both' },
  { id: 'short', name: 'ผมสั้น', icon: '✂️', suitable: 'boy' },
  { id: 'spiky', name: 'ผมตั้ง', icon: '⚡', suitable: 'boy' },
  { id: 'side', name: 'แสกข้าง', icon: '🧑', suitable: 'boy' },
  { id: 'bun', name: 'มวยผม', icon: '🍡', suitable: 'girl' },
  { id: 'shoulder', name: 'ประบ่า', icon: '💗', suitable: 'girl' },
  { id: 'curly', name: 'ผมหยิก', icon: '🌀', suitable: 'both' }
]

const defaultProfile = {
  name: 'นักผจญภัย',
  gender: 'girl',
  hairstyle: 'long',
  hair: 'brown',
  outfit: 'blue',
  skin: 'light',
  level: 1,
  xp: 0,
  completed: [],
  role: 'student',
  lesson: 1,
  mode: 'all',
  voiceGender: 'female'
}

function load() {
  try {
    return JSON.parse(localStorage.getItem(SAVE_KEY))
  } catch {
    return null
  }
}

/* เสียงพูดภาษาไทยจากไฟล์ WAV */
let activeAudio = null
let audioPlaybackId = 0
let masterVolume = 0.38
let sharedAudioContext = null

function unlockAudio() {
  try {
    const Ctx = window.AudioContext || window.webkitAudioContext
    if (!Ctx) return
    if (!sharedAudioContext || sharedAudioContext.state === 'closed') sharedAudioContext = new Ctx()
    if (sharedAudioContext.state === 'suspended') sharedAudioContext.resume().catch(() => {})
  } catch {}
}

function cleanAudioPhrase(value) {
  return String(value ?? '').normalize('NFC').replace(/\s+/g, ' ').trim()
    .replace(/^[ \t\r\n,.;:!?·•\-–—]+|[ \t\r\n,.;:!?·•\-–—]+$/g, '')
}

function chooseThaiVariant(value, gender) {
  const raw = cleanAudioPhrase(value)
  const parts = raw.split(/\s+\/\s+/).map(cleanAudioPhrase).filter(Boolean)
  if (parts.length !== 2) return raw
  const [male, female] = parts
  if (/^(ค่ะ|คะ)(?:\s|$)/.test(female) && /ครับ$/.test(male)) {
    return cleanAudioPhrase(gender === 'female' ? `${male.replace(/ครับ$/, '')}${female}` : male)
  }
  if (/^(ค่ะ|คะ|ครับ)$/.test(female) && /ครับ$/.test(male)) {
    return cleanAudioPhrase(gender === 'female' ? `${male.replace(/ครับ$/, '')}${female}` : male)
  }
  return cleanAudioPhrase(gender === 'female' ? female : male)
}

function speakFallback(text, rate = 0.88) {
  if (!('speechSynthesis' in window)) return
  window.speechSynthesis.cancel()
  const utterance = new SpeechSynthesisUtterance(text)
  utterance.lang = 'th-TH'
  utterance.rate = rate
  utterance.volume = masterVolume
  const voice = window.speechSynthesis.getVoices().find(v => v.lang?.toLowerCase().startsWith('th'))
  if (voice) utterance.voice = voice
  window.speechSynthesis.speak(utterance)
}

async function speak(text, rate = 0.88, gender = 'female') {
  const phrase = chooseThaiVariant(text, gender)
  if (!phrase) return
  const id = ++audioPlaybackId
  if (window.matchMedia?.('(pointer: coarse)').matches) {
    speakFallback(phrase, rate)
    return
  }

  try {
    if (activeAudio) {
      activeAudio.pause()
      activeAudio.currentTime = 0
      activeAudio = null
    }
    if ('speechSynthesis' in window) window.speechSynthesis.cancel()

    if (!window.crypto?.subtle) {
      speakFallback(phrase, rate)
      return
    }

    const bytes = new TextEncoder().encode(phrase.normalize('NFC'))
    const digest = await window.crypto.subtle.digest('SHA-256', bytes)
    if (id !== audioPlaybackId) return

    const hash = Array.from(new Uint8Array(digest))
      .map(byte => byte.toString(16).padStart(2, '0')).join('')

    const audio = new Audio(`${import.meta.env.BASE_URL}audio/${hash}-${gender}.wav`)
    audio.preload = 'auto'
    audio.playbackRate = rate
    audio.volume = masterVolume
    activeAudio = audio

    const fallback = () => {
      if (id !== audioPlaybackId) return
      if (activeAudio === audio) activeAudio = null
      speakFallback(phrase, rate)
    }

    audio.onerror = fallback
    audio.onended = () => {
      if (activeAudio === audio) activeAudio = null
    }

    try {
      await audio.play()
    } catch {
      fallback()
    }
  } catch {
    if (id === audioPlaybackId) speakFallback(phrase, rate)
  }
}

function stopSpeech() {
  audioPlaybackId++
  if (activeAudio) {
    activeAudio.pause()
    activeAudio.currentTime = 0
    activeAudio = null
  }
  if ('speechSynthesis' in window) window.speechSynthesis.cancel()
}

function sfx(kind = 'tap') {
  try {
    unlockAudio()
    const ctx = sharedAudioContext
    if (!ctx || ctx.state !== 'running') return
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.connect(gain)
    gain.connect(ctx.destination)
    osc.type = 'sine'
    osc.frequency.value = kind === 'win' ? 740 : kind === 'error' ? 180 : 520
    gain.gain.setValueAtTime(0.0001, ctx.currentTime)
    gain.gain.exponentialRampToValueAtTime(0.09 * masterVolume, ctx.currentTime + 0.025)
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.16)
    osc.start()
    osc.stop(ctx.currentTime + 0.18)
  } catch {}
}

let winterMusicContext = null
let winterMusicTimer = null
let winterMusicEnabled = false
let winterMusicVolume = 0.12
let winterMusicStep = 0
const winterMelody = [659.25,783.99,880,783.99,659.25,587.33,523.25,587.33,659.25,783.99,987.77,880,783.99,659.25,587.33,523.25]
function playWinterNote(freq, duration=0.48) {
  if (!winterMusicContext || winterMusicContext.state !== 'running') return
  const now=winterMusicContext.currentTime
  const osc=winterMusicContext.createOscillator(), gain=winterMusicContext.createGain()
  osc.type='sine'; osc.frequency.setValueAtTime(freq,now)
  gain.gain.setValueAtTime(0.0001,now); gain.gain.linearRampToValueAtTime(winterMusicVolume*0.18,now+0.035); gain.gain.exponentialRampToValueAtTime(0.0001,now+duration)
  osc.connect(gain); gain.connect(winterMusicContext.destination); osc.start(now); osc.stop(now+duration+0.03)
}
async function startWinterMusic(volume=0.12) {
  winterMusicVolume=volume
  const Ctx=window.AudioContext||window.webkitAudioContext
  if(!Ctx) return false
  if(!winterMusicContext) winterMusicContext=new Ctx()
  await winterMusicContext.resume()
  if(winterMusicTimer) window.clearInterval(winterMusicTimer)
  winterMusicEnabled=true; winterMusicStep=0
  const play=()=>{const f=winterMelody[winterMusicStep%winterMelody.length];playWinterNote(f,0.62); if(winterMusicStep%4===0)playWinterNote(f/2,0.95); winterMusicStep++}
  play(); winterMusicTimer=window.setInterval(play,420)
  return true
}
function stopWinterMusic(){winterMusicEnabled=false;if(winterMusicTimer)window.clearInterval(winterMusicTimer);winterMusicTimer=null;if(winterMusicContext)winterMusicContext.suspend()}

/* โมเดลตัวละคร: เพศและทรงผมเปลี่ยนรูปร่างจริง */
function Character({ profile, action = 'idle', moving = false, scale = 1 }) {
  const root = useRef()
  const la = useRef()
  const ra = useRef()
  const ll = useRef()
  const rl = useRef()

  const girl = profile.gender !== 'boy'
  const hair = hairColors[profile.hair] || hairColors.brown
  const cloth = clothes[profile.outfit] || clothes.blue
  const skin = skinColors[profile.skin] || skinColors.light
  const style = profile.hairstyle || (girl ? 'long' : 'short')

  useFrame(({ clock }) => {
    const t = clock.elapsedTime
    const walk = moving ? Math.sin(t * 10) * 0.55 : 0

    if (la.current) {
      la.current.rotation.x = walk * 0.55
      la.current.rotation.z = action === 'wai' ? 0.45 : action === 'point' ? 0.9 : action === 'think' ? -0.9 : action === 'wave' ? -1.15 : action === 'clap' ? -0.55 : 0
    }
    if (ra.current) {
      ra.current.rotation.x = -walk * 0.55
      ra.current.rotation.z = action === 'wai' ? -0.45 : action === 'point' ? -0.9 : action === 'wave' ? 1.15 : action === 'clap' ? 0.55 : action === 'think' ? 0.25 : 0
    }
    if (ll.current) ll.current.rotation.x = -walk * 0.75
    if (rl.current) rl.current.rotation.x = walk * 0.75
    if (root.current) {
      root.current.position.y = moving ? Math.abs(Math.sin(t * 10)) * 0.04 : Math.sin(t * 2) * 0.018
      root.current.rotation.z = action === 'dance' ? Math.sin(t * 7) * 0.08 : 0
    }
  })

  const material = color => <meshStandardMaterial color={color} roughness={0.75} />

  const longHair = ['long', 'shoulder', 'wavy', 'curly', 'bangs'].includes(style)
  const pony = style === 'ponytail'
  const twin = style === 'twin'
  const bun = style === 'bun'
  const bob = style === 'bob'
  const short = ['short', 'spiky', 'side'].includes(style)

  return (
    <group ref={root} scale={scale}>
      {/* ผมด้านหลัง ปรับตามทรง */}
      {longHair && (
        <group>
          <mesh position={[-0.39, 1.86, -0.12]} rotation={[0, 0, -0.05]}>
            <capsuleGeometry args={[0.19, style === 'long' || style === 'curly' ? 1.05 : 0.53, 8, 14]} />
            {material(hair)}
          </mesh>
          <mesh position={[0.39, 1.86, -0.12]} rotation={[0, 0, 0.05]}>
            <capsuleGeometry args={[0.19, style === 'long' || style === 'curly' ? 1.05 : 0.53, 8, 14]} />
            {material(hair)}
          </mesh>
        </group>
      )}

      {pony && (
        <group>
          <mesh position={[0, 2.55, -0.38]} rotation={[-0.7, 0, 0]}>
            <capsuleGeometry args={[0.17, 0.75, 8, 14]} />
            {material(hair)}
          </mesh>
          <mesh position={[0.08, 2.15, -0.7]} rotation={[0.2, 0, -0.2]}>
            <sphereGeometry args={[0.18, 16, 12]} />
            {material(hair)}
          </mesh>
        </group>
      )}

      {twin && [-1, 1].map(side => (
        <group key={side}>
          <mesh position={[side * 0.46, 2.38, -0.08]}>
            <sphereGeometry args={[0.24, 18, 14]} />
            {material(hair)}
          </mesh>
          <mesh position={[side * 0.52, 1.95, -0.1]}>
            <capsuleGeometry args={[0.16, 0.6, 8, 12]} />
            {material(hair)}
          </mesh>
          <mesh position={[side * 0.45, 2.52, 0.02]}>
            <sphereGeometry args={[0.12, 14, 12]} />
            <meshStandardMaterial color="#e9a2c1" />
          </mesh>
        </group>
      ))}

      {bun && (
        <mesh position={[0, 2.78, -0.12]}>
          <sphereGeometry args={[0.25, 18, 14]} />
          {material(hair)}
        </mesh>
      )}

      {/* ศีรษะ */}
      <mesh position={[0, 2.12, 0]} castShadow>
        <sphereGeometry args={[0.51, 32, 28]} />
        {material(skin)}
      </mesh>

      {/* หมวกผมด้านบน */}
      <mesh position={[0, 2.43, -0.06]}>
        <sphereGeometry args={[0.525, 32, 20, 0, Math.PI * 2, 0, Math.PI * (short ? 0.48 : 0.58)]} />
        {material(hair)}
      </mesh>

      {/* หน้าม้า */}
      {(style === 'bangs' || style === 'long' || style === 'shoulder' || style === 'twin' || style === 'wavy') &&
        [-0.3, -0.15, 0, 0.15, 0.3].map((x, i) => (
          <mesh key={i} position={[x, 2.35 - Math.abs(x) * 0.2, 0.35]} rotation={[0, 0, (i - 2) * 0.08]}>
            <sphereGeometry args={[0.15, 16, 12]} />
            {material(hair)}
          </mesh>
        ))}

      {style === 'spiky' && [-0.3, -0.1, 0.1, 0.3].map((x, i) => (
        <mesh key={i} position={[x, 2.72 + (i % 2) * 0.12, -0.02]} rotation={[0, 0, (i - 1.5) * 0.25]}>
          <coneGeometry args={[0.16, 0.48, 8]} />
          {material(hair)}
        </mesh>
      ))}

      {style === 'side' && (
        <mesh position={[0.2, 2.5, 0.23]} rotation={[0.2, 0, -0.45]}>
          <sphereGeometry args={[0.3, 18, 12]} />
          {material(hair)}
        </mesh>
      )}

      {style === 'curly' && Array.from({ length: 7 }, (_, i) => (
        <mesh key={i} position={[(i - 3) * 0.14, 2.55 + (i % 2) * 0.08, -0.05]}>
          <dodecahedronGeometry args={[0.19, 1]} />
          {material(hair)}
        </mesh>
      ))}

      {style === 'wavy' && [-1, 1].map(side => (
        <mesh key={side} position={[side * 0.43, 1.92, 0.04]}>
          <capsuleGeometry args={[0.12, 0.5, 7, 12]} />
          {material(hair)}
        </mesh>
      ))}

      {/* ใบหน้าและดวงตา */}
      {[-1, 1].map(side => (
        <group key={side} position={[side * 0.19, 2.13, 0.455]}>
          <mesh scale={[1, 1.35, 0.45]}>
            <sphereGeometry args={[0.11, 20, 16]} />
            <meshStandardMaterial color="white" />
          </mesh>
          <mesh position={[0, -0.015, 0.04]} scale={[0.72, 1.05, 0.55]}>
            <sphereGeometry args={[0.078, 20, 16]} />
            <meshStandardMaterial color={girl ? '#76508e' : '#557e9d'} />
          </mesh>
          <mesh position={[-0.02, 0.04, 0.078]}>
            <sphereGeometry args={[0.027, 12, 10]} />
            <meshBasicMaterial color="white" />
          </mesh>
        </group>
      ))}
      <mesh position={[0, 1.99, 0.49]}>
        <sphereGeometry args={[0.022, 10, 8]} />
        {material('#b97972')}
      </mesh>
      <mesh position={[0, 1.9, 0.475]} rotation={[0, 0, Math.PI]}>
        <torusGeometry args={[0.052, 0.009, 6, 14, Math.PI]} />
        <meshBasicMaterial color="#9d5e62" />
      </mesh>

      {/* หู */}
      {[-1, 1].map(side => (
        <mesh key={side} position={[side * 0.49, 2.1, 0]}>
          <sphereGeometry args={[0.105, 14, 12]} />
          {material(skin)}
        </mesh>
      ))}

      {/* ลำตัว: สาวน้อยและหนุ่มน้อยมีสัดส่วนต่างกัน */}
      <mesh position={[0, 1.48, 0]} castShadow scale={girl ? [0.82, 1.02, 0.8] : [1.02, 1.02, 0.92]}>
        <capsuleGeometry args={[girl ? 0.29 : 0.36, 0.55, 8, 16]} />
        {material(cloth)}
      </mesh>

      {girl && (
        <mesh position={[0, 1.13, 0]} castShadow>
          <cylinderGeometry args={[0.31, 0.49, 0.42, 24, 1]} />
          {material(cloth)}
        </mesh>
      )}

      <mesh position={[0, 1.78, 0.03]}>
        <torusGeometry args={[0.16, 0.035, 8, 20]} />
        {material('#fff2dc')}
      </mesh>

      {/* แขน */}
      <group ref={la} position={[-(girl ? 0.32 : 0.39), 1.68, 0]}>
        <mesh position={[-0.03, -0.24, 0]} rotation={[0, 0, 0.12]}>
          <capsuleGeometry args={[0.11, 0.4, 6, 12]} />
          {material(cloth)}
        </mesh>
        <mesh position={[-0.04, -0.46, 0.02]}>
          <sphereGeometry args={[0.11, 14, 12]} />
          {material(skin)}
        </mesh>
      </group>
      <group ref={ra} position={[girl ? 0.32 : 0.39, 1.68, 0]}>
        <mesh position={[0.03, -0.24, 0]} rotation={[0, 0, -0.12]}>
          <capsuleGeometry args={[0.11, 0.4, 6, 12]} />
          {material(cloth)}
        </mesh>
        <mesh position={[0.04, -0.46, 0.02]}>
          <sphereGeometry args={[0.11, 14, 12]} />
          {material(skin)}
        </mesh>
      </group>

      {/* ขา */}
      <group ref={ll} position={[-0.18, 1.12, 0]}>
        <mesh position={[0, -0.28, 0]}>
          <capsuleGeometry args={[0.14, 0.42, 6, 12]} />
          {material('#41475e')}
        </mesh>
        <mesh position={[0, -0.56, 0.1]}>
          <capsuleGeometry args={[0.14, 0.19, 5, 10]} />
          {material('#fff4e9')}
        </mesh>
      </group>
      <group ref={rl} position={[0.18, 1.12, 0]}>
        <mesh position={[0, -0.28, 0]}>
          <capsuleGeometry args={[0.14, 0.42, 6, 12]} />
          {material('#41475e')}
        </mesh>
        <mesh position={[0, -0.56, 0.1]}>
          <capsuleGeometry args={[0.14, 0.19, 5, 10]} />
          {material('#fff4e9')}
        </mesh>
      </group>

      {/* กระเป๋า */}
      <mesh position={[0, 1.45, -0.34]}>
        <boxGeometry args={[0.43, 0.48, 0.2]} />
        {material('#a97855')}
      </mesh>

      {/* เครื่องประดับตามทรง */}
      {girl && (
        <mesh position={[0.36, 2.51, 0.02]}>
          <torusGeometry args={[0.12, 0.04, 8, 16]} />
          <meshStandardMaterial color="#f4c86b" />
        </mesh>
      )}
    </group>
  )
}

/* อาคาร: โครงสร้างแยกชั้นชัดเจน หลังคาวางบนผนังพอดี */
function Building({ p, onAction }) {
  const [x, z] = p.pos
  const roofColors = ['#7865c9', '#547fc4', '#d58a67', '#b96e83', '#55a99e', '#598fc2', '#c39b59', '#8d67c9', '#65a18b']
  const index = places.findIndex(item => item.id === p.id)
  const roofColor = roofColors[index % roofColors.length]
  const trim = '#f6df9c'
  return (
    <group position={[x, 0, z]}>
      {/* ฐานอาคารและตัวอาคาร */}
      <mesh position={[0, 0.18, 0]} receiveShadow>
        <boxGeometry args={[7.05, 0.36, 5.95]} />
        <meshStandardMaterial color="#22294f" roughness={0.82} />
      </mesh>
      <mesh position={[0, 1.52, 0]} castShadow receiveShadow>
        <boxGeometry args={[6.5, 2.32, 5.4]} />
        <meshStandardMaterial color={p.color} roughness={0.78} />
      </mesh>
      {/* คิ้วอาคาร */}
      <mesh position={[0, 2.72, 0]}>
        <boxGeometry args={[6.78, 0.16, 5.68]} />
        <meshStandardMaterial color={trim} metalness={0.22} roughness={0.45} />
      </mesh>
      {/* หลังคาทรงปั้นหยาสี่ด้าน ฐานเริ่มที่ระดับคิ้ว ไม่จมเข้าไปในผนัง */}
      <mesh position={[0, 3.53, 0]} rotation={[0, Math.PI / 4, 0]} castShadow>
        <coneGeometry args={[3.92, 1.62, 4, 1]} />
        <meshStandardMaterial color={roofColor} roughness={0.58} metalness={0.12} />
      </mesh>
      {/* กองหิมะตามชายหลังคา */}
      {[-1, 1].flatMap(sx => [-1, 1].map(sz => <mesh key={`${sx}-${sz}`} position={[sx * 2.25, 3.05, sz * 1.82]} scale={[1.2, 0.34, 0.8]}>
        <sphereGeometry args={[0.72, 16, 10]} /><meshStandardMaterial color="#f3f8ff" roughness={1} />
      </mesh>))}
      <mesh position={[0, 4.36, 0]}>
        <sphereGeometry args={[0.16, 16, 12]} />
        <meshStandardMaterial color={trim} emissive={trim} emissiveIntensity={0.35} />
      </mesh>
      {/* ประตูและกรอบประตู */}
      <mesh position={[0, 1.02, 2.72]}>
        <boxGeometry args={[1.38, 1.92, 0.16]} />
        <meshStandardMaterial color="#392e62" />
      </mesh>
      <mesh position={[0, 0.94, 2.82]}>
        <boxGeometry args={[0.94, 1.72, 0.08]} />
        <meshStandardMaterial color="#9b785f" roughness={0.65} />
      </mesh>
      <mesh position={[0.32, 1.02, 2.88]}>
        <sphereGeometry args={[0.055, 12, 10]} />
        <meshStandardMaterial color="#f6d879" metalness={0.7} />
      </mesh>
      {/* หน้าต่างสองบานพร้อมกรอบ */}
      {[-2.05, 2.05].map(wx => (
        <group key={wx} position={[wx, 1.72, 2.73]}>
          <mesh><boxGeometry args={[1.22, 0.92, 0.13]} /><meshStandardMaterial color={trim} /></mesh>
          <mesh position={[0, 0, 0.085]}><boxGeometry args={[1.02, 0.72, 0.055]} /><meshStandardMaterial color="#77cde5" emissive="#286b9a" emissiveIntensity={0.28} /></mesh>
          <mesh position={[0, 0, 0.12]}><boxGeometry args={[0.055, 0.76, 0.035]} /><meshStandardMaterial color="#fff0bd" /></mesh>
          <mesh position={[0, 0, 0.12]}><boxGeometry args={[1.06, 0.05, 0.035]} /><meshStandardMaterial color="#fff0bd" /></mesh>
        </group>
      ))}
      {/* เสาไฟตกแต่งหน้าทางเข้า */}
      {[-3.15, 3.15].map(px => (
        <group key={px} position={[px, 0, 3.25]}>
          <mesh position={[0, 0.72, 0]}><cylinderGeometry args={[0.09, 0.12, 1.44, 10]} /><meshStandardMaterial color="#e6c77c" metalness={0.35} /></mesh>
          <mesh position={[0, 1.52, 0]}><sphereGeometry args={[0.19, 16, 12]} /><meshStandardMaterial color="#ffe7a1" emissive="#ffcf6b" emissiveIntensity={1.15} /></mesh>
        </group>
      ))}
      {/* ป้ายชื่ออาคาร */}
      <mesh position={[0, 2.25, 2.86]}>
        <boxGeometry args={[2.65, 0.48, 0.12]} />
        <meshStandardMaterial color="#20264c" emissive="#293b77" emissiveIntensity={0.35} />
      </mesh>
      <Text position={[0, 2.25, 2.95]} fontSize={0.25} color="#fff4c8" outlineWidth={0.018} outlineColor="#24274c" anchorX="center" anchorY="middle">{p.name}</Text>
      {/* ของตกแต่งเฉพาะสถานที่ */}
      <PlaceDecor type={p.id} />
      {/* NPC ประจำสถานที่ */}
      <group
        position={[2.05, 0, 4.35]}
        onClick={event => { event.stopPropagation(); onAction?.('interactPlace', p.id) }}
        onPointerOver={() => { if (typeof document !== 'undefined') document.body.style.cursor = 'pointer' }}
        onPointerOut={() => { if (typeof document !== 'undefined') document.body.style.cursor = '' }}
      >
        <Character profile={{ ...defaultProfile, name: p.npc, gender: 'girl', outfit: ['blue','mint','pink','purple','yellow','red','white'][index % 7], hairstyle: 'short' }} scale={0.72} />
        <Text position={[0, 2.78, 0]} fontSize={0.25} color="#fff7d8" outlineWidth={0.04} outlineColor="#242044" anchorX="center">{p.npc}</Text>
        <Text position={[0, 2.18, 0]} fontSize={0.13} color="#bdeeff" outlineWidth={0.025} outlineColor="#242044" anchorX="center">กด E เพื่อพูดคุย</Text>
      </group>
    </group>
  )
}
function PlaceDecor({ type }) {
  const colors = type === 'market' ? ['#d86c55','#e8b84f','#6caa70'] : type === 'restaurant' ? ['#b65e48','#f0c66c','#8d4d39'] : type === 'hospital' ? ['#f7fbff','#8bc8d2','#e87979'] : type === 'school' || type === 'tutor' ? ['#e9c66e','#6e9fc7','#e28e9c'] : type === 'temple' ? ['#d9b66f','#a97848','#d9828b'] : type === 'airport' || type === 'station' ? ['#7ca9c9','#e5c77c','#5d7188'] : ['#8b72bd','#d9b8ed','#f1d88c']
  return <group>
    {[-1, 1].map((side) => <group key={side} position={[side * 3.9, 0, 3.65]}>
      <mesh position={[0,0.38,0]} castShadow><boxGeometry args={[0.72,0.72,0.72]}/><meshStandardMaterial color={colors[0]} roughness={0.8}/></mesh>
      <mesh position={[0,0.77,0]}><boxGeometry args={[0.76,0.08,0.76]}/><meshStandardMaterial color={colors[1]}/></mesh>
      {[-0.18,0.18].map((x,i)=><mesh key={i} position={[x,0.86,0]}><sphereGeometry args={[0.16,12,10]}/><meshStandardMaterial color={colors[(i+1)%3]}/></mesh>)}
    </group>)}
    {type === 'market' && [-1,1].map((side)=><group key={side} position={[side*4.45,0,1.3]}>
      <mesh position={[0,1.05,0]}><boxGeometry args={[1.5,0.12,1.2]}/><meshStandardMaterial color="#c65c48"/></mesh>
      {[-0.45,0,0.45].map((x,i)=><mesh key={i} position={[x,1.3,0]}><sphereGeometry args={[0.2,12,10]}/><meshStandardMaterial color={['#df5c48','#e8b94f','#74a95f'][i]}/></mesh>)}
    </group>)}
    {(type === 'school' || type === 'tutor') && <group position={[0,0,4.15]}>
      <mesh position={[0,0.48,0]}><boxGeometry args={[1.2,0.08,0.62]}/><meshStandardMaterial color="#9b704e"/></mesh>
      {[-0.28,0,0.28].map((x,i)=><mesh key={i} position={[x,0.61,0]} rotation={[0,0,(i-1)*0.12]}><boxGeometry args={[0.22,0.12,0.3]}/><meshStandardMaterial color={colors[i%3]}/></mesh>)}
    </group>}
    {(type === 'restaurant') && <group position={[0,0,4.25]}>
      <mesh position={[0,0.72,0]}><cylinderGeometry args={[0.7,0.7,0.12,20]}/><meshStandardMaterial color="#a66c4c"/></mesh>
      {[[-0.48,0.35,0.0],[0.48,0.35,0.0]].map((v,i)=><mesh key={i} position={v}><cylinderGeometry args={[0.07,0.07,0.7,10]}/><meshStandardMaterial color="#80573f"/></mesh>)}
      <mesh position={[0,0.84,0]}><torusGeometry args={[0.23,0.07,8,16]}/><meshStandardMaterial color="#f1d68c"/></mesh>
    </group>}
    {(type === 'hospital') && <group position={[0,0,4.2]}>
      <mesh position={[0,0.65,0]}><boxGeometry args={[1.35,0.18,0.72]}/><meshStandardMaterial color="#f8fbff"/></mesh>
      <mesh position={[0,0.8,-0.22]}><boxGeometry args={[1.35,0.18,0.22]}/><meshStandardMaterial color="#7fb9c9"/></mesh>
      <mesh position={[0,0.79,0.04]}><boxGeometry args={[0.12,0.35,0.12]}/><meshStandardMaterial color="#d96868"/></mesh>
    </group>}
    {(type === 'airport' || type === 'station') && <group position={[0,0,4.25]}>
      <mesh position={[0,0.75,0]}><boxGeometry args={[1.45,0.12,0.62]}/><meshStandardMaterial color="#6f8495"/></mesh>
      <mesh position={[0,1.12,-0.2]}><boxGeometry args={[1.2,0.55,0.08]}/><meshStandardMaterial color="#477b9b"/></mesh>
      <mesh position={[0,1.12,-0.14]}><boxGeometry args={[0.06,0.34,0.04]}/><meshStandardMaterial color="#f3f4ef"/></mesh>
    </group>}
    {type === 'temple' && <group position={[0,0,4.15]}>
      <mesh position={[0,0.65,0]}><cylinderGeometry args={[0.48,0.62,0.28,8]}/><meshStandardMaterial color="#d6ad65" metalness={0.3}/></mesh>
      <mesh position={[0,1.02,0]}><coneGeometry args={[0.34,0.62,8]}/><meshStandardMaterial color="#e9c66d" metalness={0.35}/></mesh>
    </group>}
    {type === 'fortune' && <group position={[0,0,4.2]}>
      <mesh position={[0,0.72,0]}><cylinderGeometry args={[0.48,0.56,0.18,16]}/><meshStandardMaterial color="#60457d"/></mesh>
      <mesh position={[0,1.02,0]}><sphereGeometry args={[0.28,16,12]}/><meshStandardMaterial color="#9a79d0" emissive="#6d4eaa" emissiveIntensity={0.5}/></mesh>
    </group>}
  </group>
}

function VocabularyBoard({ position, place, rotation = [0, 0, 0], category }) {
  const words = category
    ? (vocabularyCategories[category]?.words || [])
    : (placeVocabulary[place?.id] || [])
  const title = category
    ? (vocabularyCategories[category]?.title || 'คำศัพท์')
    : (place?.name || 'คำศัพท์')
  const colors = ['#d33f49','#d69b18','#2869bd','#25814d','#dc7133','#8153ad','#d76d9b','#292929','#777','#805b3e']
  return <group position={position} rotation={rotation}>
    {/* โครงป้ายตั้งอยู่กับที่ และทำหน้าป้ายทั้งสองด้านเพื่ออ่านได้จากทุกทิศ */}
    <mesh position={[0,1.02,0]} castShadow>
      <cylinderGeometry args={[0.13,0.19,2.02,10]}/>
      <meshStandardMaterial color="#67452f"/>
    </mesh>
    {[0, Math.PI].map((side) => <group key={side} rotation={[0,side,0]}>
      <mesh position={[0,2.42,0.015]} castShadow receiveShadow>
        <boxGeometry args={[6.35,2.75,0.22]}/>
        <meshStandardMaterial color="#765039" roughness={0.82}/>
      </mesh>
      <mesh position={[0,2.42,0.14]}>
        <boxGeometry args={[6.08,2.49,0.045]}/>
        <meshStandardMaterial color="#fff3d5" roughness={0.9}/>
      </mesh>
      <mesh position={[0,3.48,0.18]}>
        <boxGeometry args={[3.8,0.48,0.055]}/>
        <meshStandardMaterial color="#e2c27d"/>
      </mesh>
      <Text position={[0,3.48,0.22]} fontSize={0.32} maxWidth={3.65} color="#49311f" anchorX="center" anchorY="middle" textAlign="center">{title}</Text>
      {words.slice(0,10).map((word,i)=><Text
        key={`${title}-${side}-${i}-${word}`}
        position={[-2.35+(i%5)*1.175,2.72-Math.floor(i/5)*0.72,0.18]}
        fontSize={0.255}
        maxWidth={1.12}
        color={category === 'colors' ? colors[i] : '#24594e'}
        outlineWidth={0.012}
        outlineColor="#fff8e8"
        anchorX="center"
        anchorY="middle"
        textAlign="center"
      >{word}</Text>)}
    </group>)}
  </group>
}

function WanderingNPC({ index, route, name, outfit, hair, gender='girl', isBlocked }) {
  const ref = useRef()
  const target = useRef(1)
  const pause = useRef(0)
  const stuck = useRef(0)
  const [walking,setWalking] = useState(true)
  const spawn = useRef(null)
  if(!spawn.current){
    let sx=route[0][0], sz=route[0][1]
    if(isBlocked && isBlocked(sx,sz,0.42)){
      let found=false
      for(const distance of [1,1.6,2.2,3,4,5]){
        for(let i=0;i<32;i++){
          const angle=i*Math.PI/16
          const nx=route[0][0]+Math.cos(angle)*distance
          const nz=route[0][1]+Math.sin(angle)*distance
          if(!isBlocked(nx,nz,0.42)){sx=nx;sz=nz;found=true;break}
        }
        if(found) break
      }
    }
    spawn.current=[sx,sz]
  }
  useFrame((state,dt)=>{
    if(!ref.current || route.length<2) return
    if(pause.current>0){ pause.current=Math.max(0,pause.current-dt); setWalking(false); return }
    const p=ref.current.position
    let guard=0
    while(guard<route.length){
      const candidate=route[target.current]
      if(candidate && !(isBlocked && isBlocked(candidate[0],candidate[1],0.42))) break
      target.current=(target.current+1)%route.length
      guard++
    }
    const dest=route[target.current]
    if(!dest){ setWalking(false); return }
    const dx=dest[0]-p.x, dz=dest[1]-p.z, dist=Math.hypot(dx,dz)
    if(dist<0.55){
      target.current=(target.current+1)%route.length
      pause.current=0.35+(index%4)*0.2
      stuck.current=0
      setWalking(false)
      return
    }
    const speed=0.95+(index%4)*0.12
    const step=Math.min(dist,speed*Math.min(dt,0.05))
    const desired=Math.atan2(dx,dz)
    // เลือกเฉพาะทิศที่ขยับเข้าใกล้ waypoint จริง ลดอาการหมุนวนที่เดิม
    const offsets=[0,0.28,-0.28,0.58,-0.58,0.9,-0.9,1.25,-1.25,1.65,-1.65]
    let best=null, bestScore=Infinity
    for(const offset of offsets){
      const angle=desired+offset
      const vx=Math.sin(angle), vz=Math.cos(angle)
      const nx=p.x+vx*step, nz=p.z+vz*step
      if(isBlocked && isBlocked(nx,nz,0.42)) continue
      const remaining=Math.hypot(dest[0]-nx,dest[1]-nz)
      const progress=dist-remaining
      if(progress < 0.012) continue
      const score=remaining+Math.abs(offset)*0.16
      if(score<bestScore){best={x:nx,z:nz,vx,vz};bestScore=score}
    }
    if(best){
      p.x=best.x; p.z=best.z
      ref.current.rotation.y=Math.atan2(best.vx,best.vz)
      stuck.current=0
      setWalking(true)
    } else {
      stuck.current+=dt
      setWalking(false)
    }
    // ถ้าทางตันจริง ให้ข้าม waypoint แทนการหมุนหาทางไม่รู้จบ
    if(stuck.current>0.85){
      target.current=(target.current+1)%route.length
      stuck.current=0
    }
  })
  return <group ref={ref} position={[spawn.current[0],0,spawn.current[1]]}>
    <Character profile={{...defaultProfile,name,gender,hairstyle:gender==='boy'?'short':['long','bob','ponytail','shoulder'][index%4],hair,outfit,skin:['light','warm','tan'][index%3]}} moving={walking} scale={0.76}/>
    <Text position={[0,2.48,0]} fontSize={0.18} color="#fff7e6" outlineWidth={0.035} outlineColor="#26354c" anchorX="center">{name}</Text>
  </group>
}

function TouchJoystick({ inputRef }) {
  const [stick,setStick] = useState({x:0,y:0})
  const pointerId = useRef(null)
  const origin = useRef({x:0,y:0})
  const radius = 43

  const moveStick = (clientX,clientY) => {
    const dx=clientX-origin.current.x, dy=clientY-origin.current.y
    const length=Math.hypot(dx,dy)
    const scale=length>radius ? radius/length : 1
    const x=dx*scale, y=dy*scale
    setStick({x,y})
    inputRef.current={x:x/radius,z:y/radius}
  }
  const stopStick = () => {
    pointerId.current=null
    inputRef.current={x:0,z:0}
    setStick({x:0,y:0})
  }
  return <div
    className="touch-joystick"
    aria-label="Touch movement joystick"
    onPointerDown={event=>{
      event.preventDefault()
      pointerId.current=event.pointerId
      const rect=event.currentTarget.getBoundingClientRect()
      origin.current={x:rect.left+rect.width/2,y:rect.top+rect.height/2}
      event.currentTarget.setPointerCapture(event.pointerId)
      moveStick(event.clientX,event.clientY)
    }}
    onPointerMove={event=>{
      if(pointerId.current!==event.pointerId) return
      event.preventDefault()
      moveStick(event.clientX,event.clientY)
    }}
    onPointerUp={event=>{ if(pointerId.current===event.pointerId) stopStick() }}
    onPointerCancel={stopStick}
    onLostPointerCapture={stopStick}
  >
    <span className="touch-joystick-ring">MOVE</span>
    <span className="touch-joystick-knob" style={{transform:`translate(${stick.x}px,${stick.y}px)`}} />
  </div>
}

function ChristmasLights() {
  const bulbs=['#ff6677','#ffd76b','#6fe2bd','#8fc8ff','#e4a4ff']
  const points=[]
  for(let i=0;i<24;i++){const x=-24+i*2.1; points.push([x,5.2+Math.sin(i*0.55)*0.5,-23])}
  return <group>
    {points.map((p,i)=><mesh key={i} position={p}><sphereGeometry args={[0.16,12,10]}/><meshStandardMaterial color={bulbs[i%bulbs.length]} emissive={bulbs[i%bulbs.length]} emissiveIntensity={1.8}/></mesh>)}
    {points.map((p,i)=><mesh key={`b${i}`} position={[p[0],p[1]-0.12,p[2]]}><cylinderGeometry args={[0.018,0.018,0.25,6]}/><meshStandardMaterial color="#315b4d"/></mesh>)}
    {[-1,1].map(side=><group key={side}>{Array.from({length:10},(_,i)=><mesh key={i} position={[side*27,1.2+i*0.38,-17+i*3.7]}><sphereGeometry args={[0.13,10,8]}/><meshStandardMaterial color={bulbs[(i+side+5)%5]} emissive={bulbs[(i+side+5)%5]} emissiveIntensity={1.8}/></mesh>)}</group>)}
  </group>
}

function Gift({position,color='#d85f70'}) { return <group position={position}>
  <mesh position={[0,0.28,0]}><boxGeometry args={[0.65,0.55,0.58]}/><meshStandardMaterial color={color}/></mesh>
  <mesh position={[0,0.28,0.01]}><boxGeometry args={[0.1,0.58,0.61]}/><meshStandardMaterial color="#f5d77b"/></mesh>
  <mesh position={[0,0.57,0]}><torusGeometry args={[0.17,0.045,6,12]}/><meshStandardMaterial color="#f5d77b"/></mesh>
  </group> }

function FlowerPatch({position}) { return <group position={position}>
  {Array.from({length:5},(_,i)=><group key={i} position={[(i-2)*0.24,0,Math.sin(i*2)*0.18]}>
    <mesh position={[0,0.16,0]}><cylinderGeometry args={[0.025,0.035,0.32,6]}/><meshStandardMaterial color="#478b60"/></mesh>
    <mesh position={[0,0.34,0]}><sphereGeometry args={[0.12,10,8]}/><meshStandardMaterial color={['#e98da8','#f5d36f','#a98bd7'][i%3]} emissive={['#e98da8','#f5d36f','#a98bd7'][i%3]} emissiveIntensity={0.15}/></mesh>
  </group>)}
  </group> }

function Tree({ position, scale = 1 }) {
  return (
    <group position={position} scale={scale}>
      <mesh position={[0, 0.72, 0]} castShadow><cylinderGeometry args={[0.13, 0.22, 1.44, 10]} /><meshStandardMaterial color="#654b3b" /></mesh>
      {[0, 1, 2].map((n) => <group key={n} position={[0, 0.85 + n * 0.72, 0]}>
        <mesh position={[0, 0.48, 0]} castShadow><coneGeometry args={[1.02 - n * 0.18, 1.35, 9]} /><meshStandardMaterial color={n === 1 ? '#28665d' : '#1d514c'} roughness={0.9} /></mesh>
        <mesh position={[0, 0.82, 0.015]}><coneGeometry args={[0.83 - n * 0.16, 0.92, 9, 1, true]} /><meshStandardMaterial color="#e9f5ff" roughness={1} side={THREE.DoubleSide} /></mesh>
      </group>)}
      <mesh position={[0, 3.12, 0]}><octahedronGeometry args={[0.22, 0]} /><meshStandardMaterial color="#ffe49a" emissive="#ffd45c" emissiveIntensity={1.4} /></mesh>
    </group>
  )
}

function Snowman({ position }) {
  return <group position={position}>
    <mesh position={[0, 0.62, 0]} castShadow><sphereGeometry args={[0.62, 20, 16]} /><meshStandardMaterial color="#f7fbff" roughness={0.92} /></mesh>
    <mesh position={[0, 1.42, 0]} castShadow><sphereGeometry args={[0.43, 20, 16]} /><meshStandardMaterial color="#f7fbff" roughness={0.92} /></mesh>
    <mesh position={[0, 1.43, 0.39]}><coneGeometry args={[0.11, 0.42, 12]} /><meshStandardMaterial color="#e98b4f" /></mesh>
    {[-1, 1].map(side => <mesh key={side} position={[side * 0.16, 1.58, 0.34]}><sphereGeometry args={[0.055, 12, 10]} /><meshBasicMaterial color="#20283c" /></mesh>)}
    <mesh position={[0, 1.98, 0]}><cylinderGeometry args={[0.3, 0.3, 0.12, 16]} /><meshStandardMaterial color="#344b70" /></mesh>
    <mesh position={[0, 2.2, 0]}><cylinderGeometry args={[0.19, 0.23, 0.42, 16]} /><meshStandardMaterial color="#344b70" /></mesh>
    {[-1, 0, 1].map((v, i) => <mesh key={i} position={[v * 0.16, 0.68, 0.55]}><sphereGeometry args={[0.055, 10, 8]} /><meshStandardMaterial color="#344b50" /></mesh>)}
  </group>
}

function Signpost({ position, title, subtitle = 'อ่านป้ายภาษาไทย' }) {
  return <group position={position}>
    <mesh position={[0, 0.85, 0]}><cylinderGeometry args={[0.075, 0.1, 1.7, 10]} /><meshStandardMaterial color="#79563d" /></mesh>
    <mesh position={[0, 1.48, 0.02]}><boxGeometry args={[1.65, 0.62, 0.13]} /><meshStandardMaterial color="#7b573b" /></mesh>
    <mesh position={[0, 1.48, 0.095]}><boxGeometry args={[1.48, 0.45, 0.035]} /><meshStandardMaterial color="#f1dfb7" /></mesh>
    <Text position={[0, 1.55, 0.12]} fontSize={0.19} color="#493727" anchorX="center" anchorY="middle">{title}</Text>
    <Text position={[0, 1.32, 0.12]} fontSize={0.09} color="#72583f" anchorX="center" anchorY="middle">{subtitle}</Text>
  </group>
}

function Snowfall() {
  const ref = useRef()
  const positions = useMemo(() => {
    const a = new Float32Array(700 * 3)
    for (let i = 0; i < 700; i++) { a[i * 3] = (Math.random() - 0.5) * 72; a[i * 3 + 1] = Math.random() * 25; a[i * 3 + 2] = (Math.random() - 0.5) * 72 }
    return a
  }, [])
  useFrame((_, dt) => {
    if (!ref.current) return
    const a = ref.current.geometry.attributes.position.array
    for (let i = 0; i < a.length; i += 3) { a[i + 1] -= dt * (1.6 + (i % 7) * 0.12); a[i] += Math.sin(a[i + 1] * 0.4) * dt * 0.18; if (a[i + 1] < 0) { a[i + 1] = 24; a[i] = (Math.random() - 0.5) * 72; a[i + 2] = (Math.random() - 0.5) * 72 } }
    ref.current.geometry.attributes.position.needsUpdate = true
  })
  return <points ref={ref}>
    <bufferGeometry><bufferAttribute attach="attributes-position" args={[positions, 3]} /></bufferGeometry>
    <pointsMaterial color="#f5fbff" size={0.16} sizeAttenuation transparent opacity={0.88} depthWrite={false} />
  </points>
}

function FloatingCloud({ position, speed = 0.45, scale = 1 }) {
  const ref = useRef()
  useFrame((_, dt) => {
    if (!ref.current) return
    ref.current.position.x += speed * dt
    if (ref.current.position.x > 34) ref.current.position.x = -34
  })
  return <group ref={ref} position={position} scale={scale}>
    <mesh position={[-0.65,0,0]}><sphereGeometry args={[0.72,14,10]}/><meshStandardMaterial color="#ffffff" roughness={1}/></mesh>
    <mesh position={[0,0.22,0]}><sphereGeometry args={[0.92,14,10]}/><meshStandardMaterial color="#ffffff" roughness={1}/></mesh>
    <mesh position={[0.72,0,0]}><sphereGeometry args={[0.66,14,10]}/><meshStandardMaterial color="#ffffff" roughness={1}/></mesh>
  </group>
}

function FloatingBalloon({ position, color = '#e98b9a', phase = 0 }) {
  const ref = useRef()
  useFrame((state) => {
    if (!ref.current) return
    ref.current.position.y = position[1] + Math.sin(state.clock.elapsedTime * 0.75 + phase) * 0.28
    ref.current.rotation.z = Math.sin(state.clock.elapsedTime * 0.45 + phase) * 0.045
  })
  return <group ref={ref} position={position}>
    <mesh position={[0,0.72,0]} scale={[0.62,0.82,0.56]}><sphereGeometry args={[0.72,16,12]}/><meshStandardMaterial color={color} roughness={0.48}/></mesh>
    <mesh position={[0,0.02,0]}><cylinderGeometry args={[0.2,0.17,0.24,8]}/><meshStandardMaterial color="#9b7658"/></mesh>
    <mesh position={[-0.12,0.2,0]}><cylinderGeometry args={[0.012,0.012,0.72,5]}/><meshStandardMaterial color="#8c796b"/></mesh>
    <mesh position={[0.12,0.2,0]}><cylinderGeometry args={[0.012,0.012,0.72,5]}/><meshStandardMaterial color="#8c796b"/></mesh>
    <mesh position={[0,0.42,0]}><torusGeometry args={[0.24,0.025,6,16]}/><meshStandardMaterial color="#f7e2b0"/></mesh>
  </group>
}

function AmbientTownLife() {
  return <>
    <FloatingCloud position={[-27,8,-16]} speed={0.34} scale={1.1}/>
    <FloatingCloud position={[2,10,-24]} speed={0.24} scale={0.78}/>
    <FloatingCloud position={[-18,7,18]} speed={0.29} scale={0.9}/>
    <FloatingBalloon position={[-18,5,-4]} color="#e98b9a" phase={0}/>
    <FloatingBalloon position={[20,6,9]} color="#86b8dc" phase={2.2}/>
    <FloatingBalloon position={[4,5,22]} color="#e7bd69" phase={4.1}/>
  </>
}

function RemoteAvatar({ player }) {
  const ref = useRef()
  const [speech, setSpeech] = useState('')
  const target = player.position || { x: 0, z: 9 }
  useEffect(() => {
    if (!player.speech) return
    setSpeech(player.speech)
    const timer = window.setTimeout(() => setSpeech(''), 4200)
    return () => window.clearTimeout(timer)
  }, [player.speech, player.speechAt])
  useFrame((_, dt) => {
    if (!ref.current) return
    ref.current.position.x = THREE.MathUtils.damp(ref.current.position.x, target.x ?? 0, 10, dt)
    ref.current.position.z = THREE.MathUtils.damp(ref.current.position.z, target.z ?? 0, 10, dt)
    const targetRotation = Number.isFinite(target.rotation) ? target.rotation : 0
    ref.current.rotation.y = THREE.MathUtils.damp(ref.current.rotation.y, targetRotation, 10, dt)
  })
  const remoteProfile = { ...defaultProfile, ...(player.profile || {}), name: player.name || player.profile?.name || 'เพื่อนนักผจญภัย' }
  return <group ref={ref} position={[target.x ?? 0,0,target.z ?? 0]}>
    <Character profile={remoteProfile} moving={Boolean(target.moving)} action={player.action || 'idle'} scale={0.88}/>
    {speech && <Billboard position={[0,3.62,0]}>
      <mesh position={[0,0,-0.012]}><planeGeometry args={[Math.min(5.2, Math.max(2.6, speech.length * 0.075)) + 0.10, Math.min(1.65, Math.max(0.82, Math.ceil(speech.length / 42) * 0.30 + 0.12)) + 0.10]}/><meshBasicMaterial color="#f4d58a" transparent opacity={0.98}/></mesh>
      <mesh><planeGeometry args={[Math.min(5.2, Math.max(2.6, speech.length * 0.075)), Math.min(1.65, Math.max(0.82, Math.ceil(speech.length / 42) * 0.30 + 0.12))]}/><meshBasicMaterial color="#17324a" transparent opacity={0.98}/></mesh>
      <Text position={[0,0,0.045]} fontSize={0.20} maxWidth={4.85} lineHeight={1.12} color="#ffffff" outlineWidth={0.012} outlineColor="#102536" anchorX="center" anchorY="middle">{speech}</Text>
    </Billboard>}
    <Billboard position={[0,2.28,0]}><Text fontSize={0.18} maxWidth={2.8} color="#fff8d9" outlineWidth={0.035} outlineColor="#17324a" anchorX="center" anchorY="middle">{remoteProfile.name}</Text></Billboard>
  </group>
}

function CityMailbox({ position, color = '#c94f58' }) {
  return <group position={position}>
    <mesh position={[0,0.7,0]}><boxGeometry args={[0.62,0.82,0.48]}/><meshStandardMaterial color={color} roughness={0.62}/></mesh>
    <mesh position={[0,1.15,0]}><boxGeometry args={[0.68,0.12,0.52]}/><meshStandardMaterial color="#f1d8a8"/></mesh>
    <mesh position={[0,0.88,0.25]}><boxGeometry args={[0.28,0.045,0.025]}/><meshStandardMaterial color="#3c4650"/></mesh>
    <mesh position={[0,0.28,0]}><cylinderGeometry args={[0.055,0.07,0.58,8]}/><meshStandardMaterial color="#76513a"/></mesh>
    <Text position={[0,0.72,0.255]} fontSize={0.13} color="#fff6e7" anchorX="center" anchorY="middle">จดหมาย</Text>
  </group>
}

function CityBench({ position }) {
  return <group position={position}>
    <mesh position={[0,0.48,0]}><boxGeometry args={[1.65,0.16,0.52]}/><meshStandardMaterial color="#986c49"/></mesh>
    {[ -0.58,0,0.58 ].map((x,i)=><mesh key={`back-${i}`} position={[x,0.82,-0.2]}><boxGeometry args={[0.52,0.48,0.12]}/><meshStandardMaterial color="#a87951"/></mesh>)}
    {[-0.58,0.58].map((x,i)=><mesh key={`leg-${i}`} position={[x,0.22,0]}><boxGeometry args={[0.12,0.48,0.12]}/><meshStandardMaterial color="#514b49"/></mesh>)}
    <mesh position={[0,0.66,-0.25]}><boxGeometry args={[1.7,0.08,0.08]}/><meshStandardMaterial color="#986c49"/></mesh>
  </group>
}

function CityLamp({ position }) {
  return <group position={position}>
    <mesh position={[0,1.55,0]}><cylinderGeometry args={[0.055,0.075,3.1,9]}/><meshStandardMaterial color="#394b5c"/></mesh>
    <mesh position={[0,3.15,0]}><boxGeometry args={[0.5,0.12,0.5]}/><meshStandardMaterial color="#394b5c"/></mesh>
    <mesh position={[0,3.42,0]}><sphereGeometry args={[0.22,12,10]}/><meshStandardMaterial color="#ffe7a6" emissive="#ffd16b" emissiveIntensity={1.7}/></mesh>
    <pointLight position={[0,3.35,0]} color="#ffd88a" intensity={0.65} distance={5}/>
  </group>
}

function PlaceDecorations({ place }) {
  const id = place.id
  const accent = place.color
  return <group position={[place.pos[0]+5.15,0,place.pos[1]+0.15]}>
    {id === 'school' && <>
      <mesh position={[0,0.42,0]}><boxGeometry args={[1.15,0.78,0.72]}/><meshStandardMaterial color="#b77b4e"/></mesh>
      <mesh position={[0,0.84,0.02]}><boxGeometry args={[1.05,0.08,0.66]}/><meshStandardMaterial color="#e5c58a"/></mesh>
      {[-0.28,0,0.28].map((x,i)=><mesh key={i} position={[x,0.94,0.1]} rotation={[0,0,(i-1)*0.12]}><boxGeometry args={[0.22,0.035,0.3]}/><meshStandardMaterial color={['#d95e69','#5c8bc0','#5d9a77'][i]}/></mesh>)}
      <Text position={[0,1.35,0]} fontSize={0.22} color="#4c6c61" anchorX="center">มุมอ่านหนังสือ</Text>
    </>}
    {id === 'tutor' && <>
      {[0,1,2].map(i=><mesh key={i} position={[0,i*0.2+0.35,0]}><boxGeometry args={[0.95,0.16,0.62]}/><meshStandardMaterial color={['#d56e75','#5e8dbb','#5a9b80'][i]}/></mesh>)}
      <Text position={[0,1.2,0]} fontSize={0.22} color="#4c6c61" anchorX="center">ชั้นหนังสือ</Text>
    </>}
    {id === 'market' && <>
      {[-0.42,0.42].map((x,i)=><mesh key={i} position={[x,0.32,0]}><boxGeometry args={[0.62,0.58,0.62]}/><meshStandardMaterial color="#a8784c"/></mesh>)}
      {Array.from({length:8},(_,i)=><mesh key={`fruit-${i}`} position={[-0.58+(i%4)*0.18,0.72+Math.floor(i/4)*0.08,0.03]}><sphereGeometry args={[0.12,10,8]}/><meshStandardMaterial color={['#d95f55','#e5b94f','#7cae68','#e58b52'][i%4]}/></mesh>)}
      <Text position={[0,1.08,0]} fontSize={0.22} color="#8c573e" anchorX="center">ผลไม้สด</Text>
    </>}
    {id === 'restaurant' && <>
      <mesh position={[0,0.62,0]}><cylinderGeometry args={[0.58,0.58,0.12,16]}/><meshStandardMaterial color="#986947"/></mesh>
      <mesh position={[0,0.3,0]}><cylinderGeometry args={[0.09,0.12,0.58,10]}/><meshStandardMaterial color="#76513a"/></mesh>
      <mesh position={[0,0.78,0]}><cylinderGeometry args={[0.2,0.2,0.08,16]}/><meshStandardMaterial color="#f2e5ce"/></mesh>
      <Text position={[0,1.18,0]} fontSize={0.22} color="#9a5149" anchorX="center">โต๊ะอาหาร</Text>
    </>}
    {id === 'hospital' && <>
      <mesh position={[0,0.72,0]}><boxGeometry args={[0.8,1.15,0.18]}/><meshStandardMaterial color="#fffaf0"/></mesh>
      <mesh position={[0,0.75,0.12]}><boxGeometry args={[0.16,0.68,0.05]}/><meshStandardMaterial color="#d85c60"/></mesh>
      <mesh position={[0,0.75,0.15]}><boxGeometry args={[0.55,0.16,0.05]}/><meshStandardMaterial color="#d85c60"/></mesh>
      <Text position={[0,1.48,0.13]} fontSize={0.2} color="#548d84" anchorX="center">ปฐมพยาบาล</Text>
    </>}
    {id === 'airport' && <>
      <mesh position={[0,0.3,0]}><boxGeometry args={[0.95,0.52,0.62]}/><meshStandardMaterial color="#536f8e"/></mesh>
      <mesh position={[0,0.62,0]}><boxGeometry args={[0.78,0.08,0.5]}/><meshStandardMaterial color="#e2b85f"/></mesh>
      {[-0.32,0.32].map((x,i)=><mesh key={i} position={[x,0.05,0.22]} rotation={[Math.PI/2,0,0]}><torusGeometry args={[0.12,0.035,8,14]}/><meshStandardMaterial color="#3e4d5d"/></mesh>)}
      <Text position={[0,1.02,0]} fontSize={0.22} color="#547b9d" anchorX="center">กระเป๋าเดินทาง</Text>
    </>}
    {id === 'temple' && <>
      {[ -0.35,0.35 ].map((x,i)=><group key={i} position={[x,0,0]}><mesh position={[0,0.38,0]}><cylinderGeometry args={[0.22,0.3,0.72,10]}/><meshStandardMaterial color="#bd8b5a"/></mesh><mesh position={[0,0.82,0]}><sphereGeometry args={[0.23,10,8]}/><meshStandardMaterial color="#d86d78"/></mesh></group>)}
      <Text position={[0,1.25,0]} fontSize={0.22} color="#a37a42" anchorX="center">มุมดอกไม้</Text>
    </>}
    {id === 'fortune' && <>
      <mesh position={[0,0.48,0]}><cylinderGeometry args={[0.55,0.58,0.18,12]}/><meshStandardMaterial color="#59466e"/></mesh>
      {[ -0.27,0,0.27 ].map((x,i)=><mesh key={i} position={[x,0.61,0]} rotation={[0,0,(i-1)*0.12]}><boxGeometry args={[0.22,0.3,0.035]}/><meshStandardMaterial color={['#d5b46c','#b6a2d9','#d87c8a'][i]}/></mesh>)}
      <Text position={[0,1.02,0]} fontSize={0.22} color="#7965a1" anchorX="center">โต๊ะไพ่ทำนาย</Text>
    </>}
    {id === 'station' && <>
      <mesh position={[0,0.85,0]}><cylinderGeometry args={[0.48,0.48,0.12,20]}/><meshStandardMaterial color="#f2e4c9"/></mesh>
      <mesh position={[0,0.94,0.08]}><torusGeometry args={[0.38,0.035,8,24]}/><meshStandardMaterial color="#526c7f"/></mesh>
      <Text position={[0,1.48,0]} fontSize={0.22} color="#536e80" anchorX="center">นาฬิกาสถานี</Text>
    </>}
  </group>
}

/* โลก 3D */
function World({ profile, action, onAction, moveInput, remotePlayers = {}, chatOpen = false, speech = '' }) {
  const player = useRef()
  const keys = useRef({})
  const spawn = useRef(null)
  if (!spawn.current) spawn.current = [(Math.random() - 0.5) * 4.8, 8.5 + Math.random() * 3]
  const cam = useRef(new THREE.Vector3())
  const controls = useRef()
  const previousCameraTarget = useRef(null)
  const dir = useRef(new THREE.Vector3())
  const movementVelocity = useRef(new THREE.Vector3())
  const cameraForward = useRef(new THREE.Vector3())
  const cameraRight = useRef(new THREE.Vector3())
  const worldUp = useRef(new THREE.Vector3(0, 1, 0))
  const last = useRef(0)
  const started = useRef(false)
  const [moving, setMoving] = useState(false)
  const starPositions = useMemo(() => {
    const values = new Float32Array(900 * 3)
    for (let i = 0; i < 900; i++) {
      values[i * 3] = (Math.random() - 0.5) * 150
      values[i * 3 + 1] = 12 + Math.random() * 55
      values[i * 3 + 2] = (Math.random() - 0.5) * 150
    }
    return values
  }, [])
  const trees = [[-25, 0, -19], [-25, 0, 0], [-25, 0, 20], [25, 0, -20], [25, 0, 1], [25, 0, 20], [-8, 0, -25], [8, 0, -25], [-8, 0, 25], [8, 0, 25], [-19, 0, -23], [19, 0, 23]]
  const snowmen = [[-7, 0, 7], [8, 0, -7], [-20, 0, 8], [20, 0, -8]]
  const signs = [[-8, 0, 1, 'โรงเรียน', 'เรียนรู้ทุกวัน'], [8, 0, 1, 'ตลาด', 'ซื้อของอย่างสุภาพ'], [0, 0, -8, 'ยินดีต้อนรับ', 'เมืองภาษาไทย'], [0, 0, 23, 'ทางไปสถานี', 'เดินตามป้าย']]
  const townNPCs = [
    {name:'น้องฟ้า',outfit:'pink',hair:'pink',route:[[-7,8],[-3,10],[3,10],[7,8],[7,4],[3,3],[-3,3],[-7,4]]},
    {name:'ต้นกล้า',gender:'boy',outfit:'blue',hair:'black',route:[[-9,-4],[-7,-8],[-3,-10],[3,-10],[7,-8],[9,-4],[6,-2],[-6,-2]]},
    {name:'คุณป้าแสง',outfit:'yellow',hair:'brown',route:[[-20,5],[-18,1],[-19,-4],[-22,-7],[-24,-2]]},
    {name:'น้องมิน',outfit:'mint',hair:'silver',route:[[19,7],[22,4],[24,0],[22,-4],[19,-7]]},
    {name:'พี่นนท์',gender:'boy',outfit:'red',hair:'brown',route:[[-7,17],[-4,20],[0,21],[4,20],[7,17]]},
    {name:'น้องพลอย',outfit:'purple',hair:'purple',route:[[-7,-19],[-3,-21],[2,-21],[7,-19],[5,-16],[-5,-16]]},
    {name:'คุณลุงชัย',gender:'boy',outfit:'yellow',hair:'silver',route:[[9,10],[11,7],[11,3],[9,-1],[7,2],[7,7]]},
    {name:'น้องข้าวหอม',outfit:'white',hair:'brown',route:[[-11,11],[-9,8],[-8,5],[-10,2],[-12,5]]},
    {name:'พี่เมฆ',gender:'boy',outfit:'mint',hair:'black',route:[[10,-10],[13,-8],[17,-9],[19,-12],[16,-15],[12,-14]]},
    {name:'น้องดาว',outfit:'pink',hair:'blonde',route:[[-20,-10],[-18,-13],[-15,-15],[-12,-13],[-14,-10]]}
  ]
  // หมวดคำศัพท์ 10 หมวด วางตามทางเดินรอบขอบเมือง ไม่ทับอาคาร
  const extraVocabularyBoards = [
    { x: -27, z: -18, category: 'numbers', rotation: [0, Math.PI / 2, 0] },
    { x: -27, z: -6, category: 'fruits', rotation: [0, Math.PI / 2, 0] },
    { x: -27, z: 6, category: 'colors', rotation: [0, Math.PI / 2, 0] },
    { x: -27, z: 18, category: 'animals', rotation: [0, Math.PI / 2, 0] },
    { x: 27, z: -18, category: 'food', rotation: [0, -Math.PI / 2, 0] },
    { x: 27, z: -6, category: 'family', rotation: [0, -Math.PI / 2, 0] },
    { x: 27, z: 6, category: 'body', rotation: [0, -Math.PI / 2, 0] },
    { x: 27, z: 18, category: 'transport', rotation: [0, -Math.PI / 2, 0] },
    { x: -11, z: -23, category: 'greetings', rotation: [0, 0, 0] },
    { x: 11, z: 23, category: 'daily', rotation: [0, Math.PI, 0] }
  ]
  const placeBoardPositions = places.map(p => {
    // Keep the fortune-teller board away from the market sign near the town center.
    if (p.id === 'fortune') {
      const x = 0, z = 8.2
      return { x, z, rotation: [0, Math.PI, 0] }
    }
    // Move the Thai tutor sign to the side of its building, clear of the central Christmas tree.
    if (p.id === 'tutor') {
      const x = 6.8, z = -13.4
      return { x, z, rotation: [0, Math.atan2(-x, -z), 0] }
    }
    const length = Math.hypot(p.pos[0], p.pos[1])
    const dx = length > 0.001 ? -p.pos[0] / length : 1
    const dz = length > 0.001 ? -p.pos[1] / length : 0
    const angle = Math.atan2(dx, dz)
    return { x: p.pos[0] + dx * 7.8, z: p.pos[1] + dz * 7.8, rotation: [0, angle, 0] }
  })
  const fixedObstacles = useMemo(() => [
    // ป้ายเป็นของตกแต่ง: ไม่ใส่เสาป้ายใน collision เพื่อให้ผู้เล่นเดินผ่านได้
    ...trees.map(([x,,z])=>({x,z,r:1.05})),
    ...snowmen.map(([x,,z])=>({x,z,r:0.78})),
    ...signs.map(([x,,z])=>({x,z,r:0.78})),
    {x:-22,z:-15,r:0.62},{x:22,z:15,r:0.62},
    {x:-19,z:15,r:0.95},{x:19,z:-15,r:0.95},
    {x:-5,z:-23,r:0.42},{x:5,z:-23,r:0.42},
    {x:-5,z:23,r:0.42},{x:5,z:23,r:0.42},
    {x:0,z:-8,r:1.05},
    {x:-1.2,z:-6.2,r:0.42},{x:1.15,z:-6.4,r:0.42},{x:0.2,z:-5.8,r:0.42},
    {x:-3,z:14,r:0.42},{x:3,z:14,r:0.42},{x:-23,z:-14,r:0.42},{x:22,z:15,r:0.42}
  ], [])
  const isBlocked = (x,z,radius=0.42) => {
    if(x < -29+radius || x > 29-radius || z < -25+radius || z > 25-radius) return true
    const hitsBuilding=places.some(p=>
      Math.abs(x-p.pos[0]) < 3.72+radius &&
      Math.abs(z-p.pos[1]) < 3.08+radius
    )
    if(hitsBuilding) return true
    return fixedObstacles.some(o=>Math.hypot(x-o.x,z-o.z)<o.r+radius)
  }

  useEffect(() => {
    const isTyping = target => {
      if (!target) return false
      const tag = target.tagName?.toLowerCase()
      return tag === 'input' || tag === 'textarea' || tag === 'select' || target.isContentEditable
    }
    const down = e => {
      if (chatOpen || isTyping(e.target)) {
        keys.current = {}
        return
      }
      if (['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) e.preventDefault()
      keys.current[e.code] = true
      if (e.code === 'KeyE') onAction('interact')
      if (e.code === 'KeyF') onAction('phrases')
      if (e.code === 'KeyG') onAction('gestures')
    }
    const up = e => {
      if (chatOpen || isTyping(e.target)) { keys.current = {}; return }
      keys.current[e.code] = false
    }
    const blur = () => { keys.current = {} }
    window.addEventListener('keydown', down, { passive: false })
    window.addEventListener('keyup', up)
    window.addEventListener('blur', blur)
    return () => {
      window.removeEventListener('keydown', down)
      window.removeEventListener('keyup', up)
      window.removeEventListener('blur', blur)
    }
  }, [onAction])

  useFrame((state, dt) => {
    if (!player.current) return
    if (!started.current) {
      player.current.position.set(spawn.current[0], 0, spawn.current[1])
      started.current = true
    }
    const k = keys.current
    const keyboardX=(k.KeyD || k.ArrowRight ? 1 : 0) - (k.KeyA || k.ArrowLeft ? 1 : 0)
    const keyboardZ=(k.KeyS || k.ArrowDown ? 1 : 0) - (k.KeyW || k.ArrowUp ? 1 : 0)
    const touchX=moveInput?.current?.x || 0
    const touchZ=moveInput?.current?.z || 0
    const inputX=THREE.MathUtils.clamp(keyboardX+touchX,-1,1)
    const inputZ=THREE.MathUtils.clamp(keyboardZ+touchZ,-1,1)
    // Convert input from camera space to world space so forward always follows the view.
    state.camera.getWorldDirection(cameraForward.current)
    cameraForward.current.y = 0
    if (cameraForward.current.lengthSq() < 0.0001) cameraForward.current.set(0,0,-1)
    cameraForward.current.normalize()
    cameraRight.current.crossVectors(cameraForward.current, worldUp.current).normalize()
    dir.current.set(0,0,0)
      .addScaledVector(cameraRight.current, inputX)
      .addScaledVector(cameraForward.current, -inputZ)
    if (dir.current.lengthSq() > 1) dir.current.normalize()

    const safeDt = Math.min(dt, 0.05)
    const movingInput = dir.current.lengthSq() > 0.0001
    const targetSpeed = movingInput ? 5.2 : 0
    if (movingInput) dir.current.normalize().multiplyScalar(targetSpeed)
    // Smooth acceleration and braking instead of stepping at a fixed rate.
    const blend = 1 - Math.exp(-(movingInput ? 13 : 16) * safeDt)
    movementVelocity.current.lerp(dir.current, blend)
    if (movementVelocity.current.lengthSq() < 0.0025) movementVelocity.current.set(0,0,0)
    const movingNow = movementVelocity.current.lengthSq() > 0.025
    setMoving(v => v === movingNow ? v : movingNow)

    if (movingNow) {
      const current = player.current.position
      const stepX = movementVelocity.current.x * safeDt
      const stepZ = movementVelocity.current.z * safeDt
      const nextX = THREE.MathUtils.clamp(current.x + stepX, -29, 29)
      const nextZ = THREE.MathUtils.clamp(current.z + stepZ, -25, 25)
      const blocked = isBlocked(nextX, nextZ)
      if (!blocked) {
        current.x = nextX
        current.z = nextZ
      } else {
        // Slide along walls; cancel only the blocked velocity axis.
        if (!isBlocked(nextX, current.z)) current.x = nextX
        else movementVelocity.current.x = 0
        if (!isBlocked(current.x, nextZ)) current.z = nextZ
        else movementVelocity.current.z = 0
      }
      const faceX = movementVelocity.current.x
      const faceZ = movementVelocity.current.z
      if (faceX*faceX + faceZ*faceZ > 0.02) {
        const desiredRotation = Math.atan2(faceX, faceZ)
        let angleDelta = THREE.MathUtils.euclideanModulo(desiredRotation-player.current.rotation.y+Math.PI, Math.PI*2)-Math.PI
        player.current.rotation.y += angleDelta * (1-Math.exp(-14*safeDt))
      }
    }

    player.current.position.x = THREE.MathUtils.clamp(player.current.position.x, -29, 29)
    player.current.position.z = THREE.MathUtils.clamp(player.current.position.z, -25, 25)
    const p = player.current.position
    if (controls.current) {
      if (!previousCameraTarget.current) {
        controls.current.target.set(p.x, 1.1, p.z)
        state.camera.position.set(p.x + 8, 8, p.z + 10)
        previousCameraTarget.current = new THREE.Vector3(p.x, 1.1, p.z)
      } else {
        const dx = p.x - previousCameraTarget.current.x
        const dz = p.z - previousCameraTarget.current.z
        state.camera.position.x += dx
        state.camera.position.z += dz
        controls.current.target.x += dx
        controls.current.target.z += dz
        previousCameraTarget.current.set(p.x, 1.1, p.z)
      }
      controls.current.update()
    }

    if (state.clock.elapsedTime - last.current > 0.14) {
      onAction('position', { x: p.x, z: p.z, moving: movingNow, rotation: player.current.rotation.y })
      last.current = state.clock.elapsedTime
    }
  })


  return <>
    <OrbitControls ref={controls} enableDamping dampingFactor={0.09} enablePan={false} enableRotate enableZoom minDistance={7} maxDistance={22} minPolarAngle={0.48} maxPolarAngle={1.38} rotateSpeed={0.72} />
    <color attach="background" args={['#dce9f8']} />
    <fog attach="fog" args={['#dce9f8', 52, 105]} />
    <ambientLight intensity={1.35} />
    <hemisphereLight args={['#e9f5ff', '#8da5ba', 1.05]} />
    <directionalLight position={[12, 24, 10]} intensity={2.0} castShadow />
    <pointLight position={[0, 12, 0]} color="#b8dfff" intensity={18} distance={55} />
    <pointLight position={[-16, 7, 12]} color="#ffd99a" intensity={10} distance={32} />
    <Snowfall />
    <points>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[starPositions, 3]} />
      </bufferGeometry>
      <pointsMaterial color="#dce7ff" size={0.22} sizeAttenuation transparent opacity={0.9} />
    </points>
    <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
      <planeGeometry args={[100, 100]} />
      <meshStandardMaterial color="#dce8f2" roughness={1} metalness={0.02} />
    </mesh>
    <mesh position={[0, 0.025, 0]} rotation={[-Math.PI / 2, 0, 0]}>
      <planeGeometry args={[7, 65]} />
      <meshStandardMaterial color="#a9c6dc" roughness={0.92} />
    </mesh>
    <mesh position={[0, 0.03, 0]} rotation={[-Math.PI / 2, 0, 0]}>
      <planeGeometry args={[65, 7]} />
      <meshStandardMaterial color="#a9c6dc" roughness={0.92} />
    </mesh>
    <AmbientTownLife />
    {places.map(p => <Building key={p.id} p={p} onAction={onAction} />)}
    {places.map((p,i) => <VocabularyBoard
      key={`vocab-place-${p.id}`}
      position={[placeBoardPositions[i].x,0,placeBoardPositions[i].z]}
      rotation={placeBoardPositions[i].rotation}
      place={p}
    />)}
    {extraVocabularyBoards.map((board, index) => <VocabularyBoard
      key={`vocab-category-${board.category}`}
      position={[board.x,0,board.z]}
      rotation={board.rotation}
      category={board.category}
    />)}
    {places.map(p => <PlaceDecorations key={`place-decor-${p.id}`} place={p}/>)}
    {townNPCs.map((npc,i)=><WanderingNPC key={`town-npc-${i}`} index={i} {...npc} isBlocked={isBlocked}/>)}
    <CityMailbox position={[-22,0,-15]} />
    <CityMailbox position={[22,0,15]} color="#4f789b" />
    <CityBench position={[-19,0,15]} />
    <CityBench position={[19,0,-15]} />
    <CityLamp position={[-5,0,-23]} />
    <CityLamp position={[5,0,-23]} />
    <CityLamp position={[-5,0,23]} />
    <CityLamp position={[5,0,23]} />
    <ChristmasLights />
    <group position={[0,0,0]}>
      {[-1,1].map(side=><mesh key={`river-x-${side}`} position={[side*32.2,-0.12,0]} rotation={[-Math.PI/2,0,0]}><planeGeometry args={[4.4,66]}/><meshStandardMaterial color="#73b9d3" roughness={0.18} metalness={0.22} transparent opacity={0.9}/></mesh>)}
      {[-1,1].map(side=><mesh key={`river-z-${side}`} position={[0,-0.12,side*28.2]} rotation={[-Math.PI/2,0,0]}><planeGeometry args={[68,4.2]}/><meshStandardMaterial color="#73b9d3" roughness={0.18} metalness={0.22} transparent opacity={0.9}/></mesh>)}
      {Array.from({length:18},(_,i)=><group key={`ice-${i}`} position={[(i%2?1:-1)*(30.4+(i%3)*1.2),0,(i-9)*3.0]}><mesh position={[0,0.45,0]} rotation={[0,(i%4)*0.4,0]}><coneGeometry args={[0.8+(i%3)*0.25,1.8+(i%4)*0.4,5]}/><meshStandardMaterial color="#b9e6f2" roughness={0.35} metalness={0.12}/></mesh></group>)}
      {Array.from({length:18},(_,i)=><group key={`ice-z-${i}`} position={[(i-9)*3.4,0,(i%2?1:-1)*27.1]}><mesh position={[0,0.42,0]} rotation={[0,(i%5)*0.3,0]}><coneGeometry args={[0.7+(i%3)*0.22,1.4+(i%4)*0.3,5]}/><meshStandardMaterial color="#c7edf6" roughness={0.35}/></mesh></group>)}
    </group>
    <group position={[0,0,-1]}>
      <Tree position={[0,0,-7]} scale={2.05} />
      <mesh position={[0,7.5,-7]}><octahedronGeometry args={[0.42,0]}/><meshStandardMaterial color="#ffe38b" emissive="#ffcf57" emissiveIntensity={2}/></mesh>
      {Array.from({length:26},(_,i)=>{const a=i*2.4;const r=0.8+(i%5)*0.32;return <mesh key={`tree-light-${i}`} position={[Math.cos(a)*r,1.8+(i%6)*0.95,-7+Math.sin(a)*r]}><sphereGeometry args={[0.12,10,8]}/><meshStandardMaterial color={['#ff6677','#ffd76b','#77e0bd','#8fc8ff'][i%4]} emissive={['#ff6677','#ffd76b','#77e0bd','#8fc8ff'][i%4]} emissiveIntensity={2}/></mesh>})}
      <Gift position={[-1.2,0,-6.2]}/><Gift position={[1.15,0,-6.4]} color="#4c9d7c"/><Gift position={[0.2,0,-5.8]} color="#6d7dc3"/>
    </group>
    {[[-24,0,12],[24,0,12],[-12,0,-23],[13,0,23],[-4,0,18],[5,0,-20],[-21,0,-20],[21,0,20],[-17,0,22],[17,0,-22],[-27,0,2],[27,0,-2]].map((p,i)=><FlowerPatch key={`flowers-${i}`} position={p}/>)}
    {[[-3,0,14],[3,0,14],[-23,0,-14],[22,0,15]].map((p,i)=><Gift key={`road-gift-${i}`} position={p} color={['#d85f70','#4c9d7c','#6d7dc3','#e3b94f'][i]}/>)}
    {trees.map((p, i) => <Tree key={i} position={p} />)}
    {snowmen.map((p, i) => <Snowman key={`snow-${i}`} position={p} />)}
    {signs.map(([x, y, z, title, subtitle], i) => <Signpost key={`sign-${i}`} position={[x, y, z]} title={title} subtitle={subtitle} />)}
    <group ref={player}>
      <Character profile={profile} moving={moving} action={action} />
      {speech && <Billboard position={[0,3.62,0]}>
      <mesh position={[0,0,-0.012]}><planeGeometry args={[Math.min(5.2, Math.max(2.6, speech.length * 0.075)) + 0.10, Math.min(1.65, Math.max(0.82, Math.ceil(speech.length / 42) * 0.30 + 0.12)) + 0.10]}/><meshBasicMaterial color="#f4d58a" transparent opacity={0.98}/></mesh>
      <mesh><planeGeometry args={[Math.min(5.2, Math.max(2.6, speech.length * 0.075)), Math.min(1.65, Math.max(0.82, Math.ceil(speech.length / 42) * 0.30 + 0.12))]}/><meshBasicMaterial color="#17324a" transparent opacity={0.98}/></mesh>
      <Text position={[0,0,0.045]} fontSize={0.20} maxWidth={4.85} lineHeight={1.12} color="#ffffff" outlineWidth={0.012} outlineColor="#102536" anchorX="center" anchorY="middle">{speech}</Text>
    </Billboard>}
    </group>
    {Object.entries(remotePlayers).map(([id, remote]) => (
      <RemoteAvatar key={id} player={remote} />
    ))}
  </>
}

/* เข้าสู่ระบบทดลอง */
function Auth({ onAuth }) {
  const [tab, setTab] = useState('signup')
  const [role, setRole] = useState('student')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [name, setName] = useState('')

  return <div className="screen">
    <div className="auth-card">
      <div className="brand-mark">🌸</div>
      <p className="eyebrow">A LITTLE WORLD OF THAI</p>
      <h1>Thai World Adventures</h1>
      <p className="muted">ผจญภัย เรียนรู้ และพูดภาษาไทย</p>
      <form onSubmit={e => { e.preventDefault(); onAuth({ email: `guest-${Date.now()}@local.invalid`, name: name.trim() || 'นักผจญภัย', role: 'guest', guest: true }) }}>
        <label>ชื่อที่ใช้ในเมือง<input maxLength={18} value={name} onChange={e => setName(e.target.value)} placeholder="พิมพ์ชื่อที่อยากให้เพื่อนเห็น" /></label>
        <button className="primary wide">เข้าเมืองและเริ่มผจญภัย ✨</button>
      </form>
      <p className="tiny-note">เข้าเล่นได้ทันที ไม่ต้องสมัครสมาชิก · บันทึกตัวละครไว้ในเบราว์เซอร์นี้</p>
    </div>
  </div>
}

/* หน้าสร้างตัวละคร */
function Creator({ profile, onSave }) {
  const [p, setP] = useState({
    ...defaultProfile,
    ...profile,
    hairstyle: profile.hairstyle || (profile.gender === 'boy' ? 'short' : 'long')
  })
  const set = (key, value) => setP(old => ({ ...old, [key]: value }))

  const availableStyles = hairstyles.filter(h => h.suitable === 'both' || h.suitable === p.gender)

  const changeGender = gender => {
    setP(old => ({
      ...old,
      gender,
      hairstyle: gender === 'boy' ? 'short' : 'long'
    }))
  }

  const colorOptions = (key, options) => (
    <div className="creator-option-grid">
      {options.map(([value, label, color]) => (
        <button type="button" key={value} className={`creator-option ${p[key] === value ? 'selected' : ''}`} onClick={() => set(key, value)}>
          {color && <i style={{ background: color }} />}
          {label}
        </button>
      ))}
    </div>
  )

  return <div className="screen creator-screen">
    <div className="creator-card">
      <div className="creator-preview">
        <div className="preview-glow" />
        <Canvas camera={{ position: [0, 1.8, 7], fov: 30 }} onCreated={({ camera }) => camera.lookAt(0, 1.35, 0)} dpr={[1, 1.5]}>
          <ambientLight intensity={1.7} />
          <directionalLight position={[3, 6, 4]} intensity={2} />
          <Character profile={p} scale={1.05} />
        </Canvas>
        <div className="preview-name">{p.name || 'นักผจญภัย'}</div>
        <div className="preview-style">{p.gender === 'girl' ? 'สาวน้อย' : 'หนุ่มน้อย'} · {hairstyles.find(h => h.id === p.hairstyle)?.name}</div>
      </div>

      <div className="creator-controls">
        <p className="eyebrow">YOUR AVATAR</p>
        <h1>สร้างตัวละคร</h1>

        <label>ชื่อตัวละคร<input maxLength="18" value={p.name} onChange={e => set('name', e.target.value)} /></label>

        <div className="choice-block">
          <span>เพศ</span>
          {colorOptions('gender', [['girl', 'สาวน้อย'], ['boy', 'หนุ่มน้อย']])}
        </div>

        <div className="choice-block">
          <span>ทรงผม · {availableStyles.length} แบบ</span>
          <div className="creator-option-grid hairstyle-grid">
            {availableStyles.map(h => (
              <button type="button" key={h.id} className={`creator-option hairstyle-option ${p.hairstyle === h.id ? 'selected' : ''}`} onClick={() => set('hairstyle', h.id)}>
                <b>{h.icon}</b>
                {h.name}
              </button>
            ))}
          </div>
        </div>

        <div className="choice-block">
          <span>สีผม</span>
          {colorOptions('hair', Object.entries(hairColors).map(([k, v]) => [k, k, v]))}
        </div>

        <div className="choice-block">
          <span>ชุด</span>
          {colorOptions('outfit', Object.entries(clothes).map(([k, v]) => [k, k, v]))}
        </div>

        <div className="choice-block">
          <span>สีผิว</span>
          {colorOptions('skin', Object.entries(skinColors).map(([k, v]) => [k, k, v]))}
        </div>

        <button className="primary wide" onClick={() => onSave(p)}>บันทึกตัวละครและเริ่มเล่น ✨</button>
      </div>
    </div>
  </div>
}

/* ภารกิจ */
function TaskModal({ place, onClose, onReward, profile }) {
  const [mode, setMode] = useState('all')
  const [lesson, setLesson] = useState(1)
  const [task, setTask] = useState(null)
  const [answer, setAnswer] = useState('')
  const [feedback, setFeedback] = useState('')
  const questionHistory = useRef(new Map())
  const voiceGender = profile.voiceGender || 'female'

  const pick = (nextMode = mode) => {
    setMode(nextMode)
    const seen = questionHistory.current.get(place.id) || []
    let remaining = place.tasks.map((item, index) => ({ item, index })).filter(entry => !seen.includes(entry.index))
    if (remaining.length === 0) { questionHistory.current.set(place.id, []); remaining = place.tasks.map((item, index) => ({ item, index })) }
    const chosen = remaining[Math.floor(Math.random() * remaining.length)]
    questionHistory.current.set(place.id, [...(questionHistory.current.get(place.id) || []), chosen.index])
    const selected = [...chosen.item]
    selected[2] = [...selected[2]].sort(() => Math.random() - 0.5)
    setTask({ ...selected, mode: nextMode })
    setAnswer('')
    setFeedback('')
  }

  useEffect(() => { pick('all') }, [place.id])

  const correct = task && answer === task[3]

  return <div className="overlay">
    <div className="place-card task-modal">
      <button className="x-button" onClick={onClose}>×</button>
      <div className="place-hero" style={{ background: place.color }}>
        <span>{place.emoji}</span><div><small>{place.en}</small><h2>{place.name}</h2></div>
      </div>
      <div className="npc-line"><b>{place.npc}</b><span>{place.role}</span><button onClick={() => speak(place.intro, 0.88, voiceGender)}>🔊 ฟัง</button></div>
      <p className="place-desc">{place.intro}</p>
      {place.id === 'school' && <div className="lesson-picker"><b>หลักสูตรโรงเรียน</b><select value={lesson} onChange={e => setLesson(Number(e.target.value))}>{Array.from({ length: 10 }, (_, i) => <option value={i + 1} key={i}>บทที่ {i + 1}</option>)}</select></div>}
      {place.id === 'fortune' && <p className="place-desc">🔮 คำทำนายเพื่อความบันเทิง พร้อมแบบฝึกคำศัพท์และประโยคภาษาไทย</p>}
      <h3>เลือกโหมดฝึก 8 แบบ</h3>
      <div className="mode-grid">
        {modes.map(m => <button key={m.id} className={mode === m.id ? 'selected' : ''} onClick={() => pick(m.id)}><span>{m.icon}</span><b>{m.name}</b></button>)}
        <button className={mode === 'all' ? 'selected' : ''} onClick={() => pick('all')}><span>🌈</span><b>แบบรวมทุกทักษะ</b></button>
      </div>
      {task && <section className="quest-box">
        <div className="task-top"><b>🎯 ภารกิจสุ่ม · {task[0]}</b><button onClick={() => pick()}>🔀 สุ่มภารกิจใหม่</button></div>
        <p>{task[1]}</p>
        {(task.mode === 'listen' || task.mode === 'speak') && <button className="listen-button" onClick={() => speak(task[4], 0.88, voiceGender)}>🔊 ฟัง: {task[4]}</button>}
        {task.mode === 'read' && <div className="reading-card"><b>{task[4]}</b><span>{task[5]}</span><button onClick={() => speak(task[4], 0.88, voiceGender)}>🔊</button></div>}
        {task.mode === 'dialogue' && <div className="dialogue"><b>{place.npc}:</b> {task[1]} <button onClick={() => speak(task[1], 0.88, voiceGender)}>🔊</button></div>}
        <div className="answer-list">{task[2].map(choice => <button key={choice} className={answer === choice ? 'chosen' : ''} onClick={() => { setAnswer(choice); setFeedback('') }}>{choice}</button>)}</div>
        {feedback === 'ok' && <p className="feedback good">เก่งมาก! ผ่านภารกิจของสถานที่นี้แล้ว 🎉</p>}
        {feedback === 'bad' && <p className="feedback bad">ยังไม่ถูก ลองใหม่อีกครั้งนะ</p>}
        <button className="primary wide" disabled={!answer || feedback === 'ok'} onClick={() => {
          if (correct) { setFeedback('ok'); sfx('win'); onReward(place) }
          else { setFeedback('bad'); sfx('error') }
        }}>ตรวจคำตอบ</button>
        {feedback === 'ok' && <button className="primary wide" onClick={() => pick()}>ภารกิจถัดไป ➜</button>}
      </section>}
    </div>
  </div>
}

/* แอปหลัก */
function App() {
  const saved = load()
  const [account, setAccount] = useState(saved?.account || null)
  const [profile, setProfile] = useState({ ...defaultProfile, ...(saved?.profile || {}) })
  const [screen, setScreen] = useState(saved?.account ? (saved?.profile?.name ? 'game' : 'creator') : 'auth')
  const [place, setPlace] = useState(null)
  const [toast, setToast] = useState('')
  const [modal, setModal] = useState('')
  const [position, setPosition] = useState({ x: 0, z: 0 })
  const [gesture, setGesture] = useState('idle')
  const [speech, setSpeech] = useState('')
  const [showQuest,setShowQuest] = useState(true)
  const [onlineStatus, setOnlineStatus] = useState('connecting')
  const [onlinePlayers, setOnlinePlayers] = useState({})
  const [chatOpen, setChatOpen] = useState(false)
  const [chatDraft, setChatDraft] = useState('')
  const [chatMessages, setChatMessages] = useState([])
  const channelRef = useRef(null)
  const onlineUserId = useRef(null)
  const currentPositionRef = useRef({ x: 0, z: 9, moving: false, rotation: 0 })
  const profileRef = useRef(profile)
  profileRef.current = profile
  const moveInput = useRef({x:0,z:0})
  const [soundVolume, setSoundVolume] = useState(0.38)
  const [musicOn, setMusicOn] = useState(false)
  const [musicVolume, setMusicVolume] = useState(0.12)
  useEffect(() => {
    if (screen !== 'game') return
    setOnlineStatus('connecting')
    if (!onlineConfigured || !supabase) {
      setOnlineStatus('setup')
      return
    }
    let active = true
    let channel = null

    const connect = async () => {
      let { data: { session } } = await supabase.auth.getSession()
      if (!session) {
        const result = await supabase.auth.signInAnonymously()
        if (result.error) throw result.error
        session = result.data.session
      }
      if (!active || !session?.user?.id) return
      const userId = session.user.id
      onlineUserId.current = userId

      const { data: cloudSave, error: cloudError } = await supabase
        .from('game_profiles')
        .select('profile, completed, display_name')
        .eq('user_id', userId)
        .maybeSingle()
      if (cloudError) console.warn('Cloud save load:', cloudError.message)
      const localProfile = load()?.profile
      if (active && cloudSave?.profile && !localProfile?.name) {
        const restored = { ...defaultProfile, ...cloudSave.profile, completed: cloudSave.completed || cloudSave.profile.completed || [] }
        setProfile(restored)
        localStorage.setItem(SAVE_KEY, JSON.stringify({ account: { id: userId, name: restored.name, role: restored.role, guest: true }, profile: restored }))
      }

      channel = supabase.channel('thai-world-town-main', {
        config: { presence: { key: userId }, broadcast: { self: false, ack: true } }
      })
      channel
        .on('presence', { event: 'sync' }, () => {
          const presence = channel.presenceState()
          const next = {}
          Object.entries(presence).forEach(([key, metas]) => {
            metas.forEach(meta => {
              const id = meta.userId || key
              if (id !== userId) next[id] = { ...meta, userId: id }
            })
          })
          setOnlinePlayers(previous => {
            const merged = { ...next }
            Object.entries(previous).forEach(([id, value]) => { if (merged[id]) merged[id] = { ...value, ...merged[id] } })
            return merged
          })
        })
        .on('broadcast', { event: 'player-update' }, ({ payload }) => {
          if (!active || !payload?.userId || payload.userId === userId) return
          setOnlinePlayers(previous => ({ ...previous, [payload.userId]: { ...previous[payload.userId], ...payload } }))
        })
        .on('broadcast', { event: 'player-request' }, () => {
          if (!active || !channel) return
          const currentProfile = profileRef.current
          channel.send({
            type: 'broadcast',
            event: 'player-update',
            payload: {
              userId,
              name: currentProfile.name || 'นักผจญภัย',
              profile: currentProfile,
              position: currentPositionRef.current
            }
          })
        })
        .on('broadcast', { event: 'player-action' }, ({ payload }) => {
          if (!active || !payload?.userId || payload.userId === userId) return
          setOnlinePlayers(previous => ({ ...previous, [payload.userId]: { ...previous[payload.userId], ...payload } }))
        })
        .on('broadcast', { event: 'player-speech' }, ({ payload }) => {
          if (!active || !payload?.userId || payload.userId === userId || !payload?.text) return
          setOnlinePlayers(previous => ({ ...previous, [payload.userId]: { ...previous[payload.userId], ...payload, speech: payload.text, speechAt: payload.speechAt || Date.now() } }))
          speak(payload.text, 0.88, payload.voiceGender || 'female')
        })
        .on('broadcast', { event: 'player-chat' }, ({ payload }) => {
          if (!active || !payload?.name || !payload?.message) return
          const receivedAt = payload.sentAt || Date.now()
          setChatMessages(previous => [...previous.slice(-39), { ...payload, id: `${receivedAt}-${Math.random()}` }])
          if (payload.userId && payload.userId !== userId) {
            setOnlinePlayers(previous => ({
              ...previous,
              [payload.userId]: {
                ...previous[payload.userId],
                name: payload.name,
                speech: payload.message,
                speechAt: receivedAt
              }
            }))
          }
        })
        .subscribe(async status => {
          if (!active) return
          if (status === 'SUBSCRIBED') {
            setOnlineStatus('online')
            const currentProfile = profileRef.current
            const presence = { userId, name: currentProfile.name || 'นักผจญภัย', profile: currentProfile, position: { x: 0, z: 9, moving: false } }
            await channel.track(presence)
            await channel.send({ type: 'broadcast', event: 'player-update', payload: presence })
            // ผู้เล่นที่เพิ่งเข้ามาขอตำแหน่งล่าสุดจากทุกคนในเมือง
            await channel.send({ type: 'broadcast', event: 'player-request', payload: { requesterId: userId } })
          } else if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') {
            setOnlineStatus('error')
          }
        })
      channelRef.current = channel
    }

    connect().catch(error => {
      console.error('Online connection failed:', error)
      if (active) setOnlineStatus('error')
    })

    return () => {
      active = false
      channelRef.current = null
      onlineUserId.current = null
      setOnlinePlayers({})
      if (channel && supabase) supabase.removeChannel(channel)
    }
  }, [screen])

  useEffect(() => {
    if (screen !== 'game' || !supabase || !onlineUserId.current || onlineStatus !== 'online') return
    const timeout = window.setTimeout(async () => {
      const userId = onlineUserId.current
      if (!userId) return
      const { error } = await supabase.from('game_profiles').upsert({
        user_id: userId,
        display_name: profile.name || 'นักผจญภัย',
        profile,
        completed: profile.completed || [],
        updated_at: new Date().toISOString()
      }, { onConflict: 'user_id' })
      if (error) console.warn('Cloud save failed:', error.message)
    }, 700)
    return () => window.clearTimeout(timeout)
  }, [profile, screen, onlineStatus])

  useEffect(() => {
    if (onlineStatus !== 'online' || !channelRef.current || !onlineUserId.current) return
    const presence = {
      userId: onlineUserId.current,
      name: profile.name || 'นักผจญภัย',
      profile,
      position
    }
    channelRef.current.track(presence)
    channelRef.current.send({ type: 'broadcast', event: 'player-update', payload: presence })
  }, [profile, onlineStatus])
  useEffect(() => {
    masterVolume = soundVolume
  }, [soundVolume])
  useEffect(() => {
    const unlock = () => unlockAudio()
    window.addEventListener('pointerdown', unlock, { passive: true })
    window.addEventListener('touchstart', unlock, { passive: true })
    return () => {
      window.removeEventListener('pointerdown', unlock)
      window.removeEventListener('touchstart', unlock)
    }
  }, [])
  useEffect(() => { winterMusicVolume = musicVolume }, [musicVolume])
  useEffect(() => () => stopWinterMusic(), [])
  const toggleMusic = async () => { if (musicOn) { stopWinterMusic(); setMusicOn(false) } else { const ok=await startWinterMusic(musicVolume); setMusicOn(Boolean(ok)); if(!ok)notify('เบราว์เซอร์นี้ไม่รองรับเพลงพื้นหลัง') } }

  const persist = useCallback((nextAccount, nextProfile) => {
    localStorage.setItem(SAVE_KEY, JSON.stringify({ account: nextAccount, profile: nextProfile }))
    setAccount(nextAccount)
    setProfile(nextProfile)
  }, [])

  const notify = message => {
    setToast(message)
    window.setTimeout(() => setToast(''), 2400)
  }

  const auth = data => {
    const next = { ...profile, name: data.name, role: data.role }
    persist(data, next)
    setScreen('creator')
  }

  const reward = pl => {
    setProfile(old => {
      const next = {
        ...old,
        completed: old.completed.includes(pl.id) ? old.completed : [...old.completed, pl.id]
      }
      localStorage.setItem(SAVE_KEY, JSON.stringify({ account, profile: next }))
      return next
    })
  }

  const saveCharacter = next => {
    persist(account, next)
    setScreen('game')
    notify('บันทึกตัวละครแล้ว!')
  }

  const triggerGesture = useCallback(action => {
    setGesture(action)
    const channel = channelRef.current
    const userId = onlineUserId.current
    if (channel && userId) channel.send({ type: 'broadcast', event: 'player-action', payload: { userId, action } })
    window.setTimeout(() => {
      setGesture('idle')
      if (channel && userId) channel.send({ type: 'broadcast', event: 'player-action', payload: { userId, action: 'idle' } })
    }, 2400)
  }, [])

  const onAction = useCallback((type, data) => {
    if (type === 'interactPlace') {
      const selected = places.find(p => p.id === data)
      if (selected) { setPlace(selected); sfx('door') }
    }
    if (type === 'interact') {
      const nearest = places.map(p => ({ ...p, d: Math.hypot(position.x - p.pos[0], position.z - p.pos[1]) })).sort((a, b) => a.d - b.d)[0]
      if (nearest && nearest.d < 10) { setPlace(nearest); sfx('door') }
      else notify('เดินเข้าใกล้ NPC หรือแตะตัว NPC เพื่อพูดคุย')
    }
    if (type === 'phrases') setModal('phrases')
    if (type === 'gestures') setModal('gestures')
    if (type === 'position') {
      currentPositionRef.current = data
      if (Math.floor(data.x) !== Math.floor(position.x) || Math.floor(data.z) !== Math.floor(position.z)) setPosition(data)
      const channel = channelRef.current
      const userId = onlineUserId.current
      if (channel && userId) {
        channel.send({ type: 'broadcast', event: 'player-update', payload: {
          userId, name: profileRef.current.name || 'นักผจญภัย',
          profile: profileRef.current, position: data
        } })
      }
    }
  }, [position])


  const sendChat = event => {
    event.preventDefault()
    const message = chatDraft.trim().slice(0, 180)
    if (!message) return
    const sentAt = Date.now()
    const payload = { userId: onlineUserId.current, name: profile.name || 'นักผจญภัย', message, sentAt }
    setChatMessages(previous => [...previous.slice(-39), { ...payload, id: `${sentAt}-self`, self: true }])

    // Show the typed chat as a speech bubble above the local avatar.
    setSpeech(message)
    window.clearTimeout(window.__twaSpeechTimer)
    window.__twaSpeechTimer = window.setTimeout(() => setSpeech(''), 5200)

    if (channelRef.current) {
      channelRef.current.send({ type: 'broadcast', event: 'player-chat', payload })
      channelRef.current.send({
        type: 'broadcast',
        event: 'player-speech',
        payload: {
          userId: onlineUserId.current,
          name: profile.name || 'นักผจญภัย',
          text: message,
          speechAt: sentAt,
          voiceGender: profile.voiceGender || 'female'
        }
      })
    }
    setChatDraft('')
  }

  const toggleVoice = () => {
    const next = { ...profile, voiceGender: profile.voiceGender === 'female' ? 'male' : 'female' }
    persist(account, next)
    stopSpeech()
    notify(next.voiceGender === 'female' ? 'เปลี่ยนเป็นเสียงผู้หญิงแล้ว' : 'เปลี่ยนเป็นเสียงผู้ชายแล้ว')
  }

  const logout = () => {
    stopSpeech()
    if (supabase) supabase.auth.signOut()
    localStorage.removeItem(SAVE_KEY)
    setAccount(null)
    setProfile(defaultProfile)
    setScreen('auth')
  }

  if (screen === 'auth') return <Auth onAuth={auth} />
  if (screen === 'creator') return <Creator profile={profile} onSave={saveCharacter} />

  const voiceGender = profile.voiceGender || 'female'

  return <main className="game-shell">
    <Canvas shadows camera={{ position: [8, 8, 10], fov: 52 }} dpr={[1, 1.5]}>
      <World profile={profile} action={gesture} onAction={onAction} moveInput={moveInput} remotePlayers={onlinePlayers} chatOpen={chatOpen} speech={speech} />
    </Canvas>
    {!chatOpen && <TouchJoystick inputRef={moveInput} />}
    {!chatOpen && <button className="mobile-interact" onPointerDown={unlockAudio} onClick={() => onAction('interact')}>คุยกับ NPC</button>}
    <div className="touch-camera-hint">ลากนิ้วบนพื้นที่ว่างเพื่อหมุนกล้อง · ใช้ 2 นิ้วเพื่อซูม</div>

    <header className="topbar">
      <div className="brand"><span>🎄</span><div><b>THAI WORLD</b><small>WINTER TOWN · THAI ADVENTURES</small></div></div>
      <div className="player-chip">
        <span className={`online-pill ${onlineStatus}`} title={onlineStatus === 'online' ? 'เชื่อมต่อเมืองออนไลน์แล้ว' : 'สถานะการเชื่อมต่อ'}>
          {onlineStatus === 'online' ? `🟢 ออนไลน์ ${Object.keys(onlinePlayers).length + 1}` : onlineStatus === 'setup' ? '⚪ ยังไม่ตั้งค่าออนไลน์' : onlineStatus === 'error' ? '🔴 เชื่อมต่อไม่ได้' : '🟡 กำลังเชื่อมต่อ'}
        </span>
        <span>🧭 {profile.completed.length}/{places.length} สถานที่</span>
        <button onClick={() => setChatOpen(v => !v)}>💬 แชต</button>
        <button onClick={() => setScreen('creator')}>ตัวละคร</button>
        <button onClick={toggleVoice}>{voiceGender === 'female' ? '👩 เสียงหญิง' : '👨 เสียงชาย'}</button>
        <button onClick={toggleMusic}>{musicOn ? '🎵 ปิดเพลง' : '🎄 เปิดเพลง'}</button>
        <label className="volume-control" title="ระดับเสียงเพลงคริสต์มาส">🎶 <input aria-label="ระดับเสียงเพลง" type="range" min="0" max="0.3" step="0.01" value={musicVolume} onChange={e=>setMusicVolume(Number(e.target.value))}/></label>
        <label className="volume-control" title="ระดับเสียงพูดและเอฟเฟกต์">🔉 <input aria-label="ระดับเสียง" type="range" min="0" max="1" step="0.05" value={soundVolume} onChange={e => setSoundVolume(Number(e.target.value))} /></label>
        <button onClick={() => window.open('https://thai-language-world.vercel.app/', '_blank', 'noopener,noreferrer')}>🌐 กลับไปเรียนภาษาไทย</button>
<button onClick={() => setShowQuest(v=>!v)}>{showQuest ? 'ซ่อนภารกิจ' : 'ภารกิจ'}</button>
        <button onClick={logout}>ออก</button>
      </div>
    </header>

    {showQuest && <aside className="quest-hud">
      <small>YOUR JOURNEY · {profile.role === 'teacher' ? 'TEACHER' : 'ADVENTURER'}</small>
      <h3>🌟 สำรวจโลกภาษาไทย</h3>
      <p>เดินสำรวจ คุยกับ NPC และทำภารกิจภาษาไทย</p>
      <div className="progress-track"><i style={{ width: `${Math.min(100, profile.completed.length / places.length * 100)}%` }} /></div>
      <small>{profile.completed.length}/{places.length} สถานที่ที่ผ่านภารกิจ</small>
      <div className="mini-places">{places.map(p => <button key={p.id} onClick={() => setPlace(p)}><span>{p.emoji}</span>{p.name}</button>)}</div>
    </aside>}

    {!chatOpen && <div className="controls-hud">
      <b>🎮 ควบคุม</b>
      <p><kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd> / ลูกศร เดิน · เลือกสถานที่เพื่อคุยกับ NPC</p>
      <p><kbd>F</kbd> ประโยคพูด · <kbd>G</kbd> ท่าทางที่รองรับ</p>
    </div>}

    {chatOpen && <section className="town-chat">
      <header><b>💬 แชตเมือง · {Object.keys(onlinePlayers).length + (onlineStatus === 'online' ? 1 : 0)} คน</b><button onClick={() => setChatOpen(false)} aria-label="ปิดแชต">×</button></header>
      <div className="town-chat-messages">
        {chatMessages.length === 0 && <p className="chat-empty">ทักทายเพื่อนในเมืองได้เลย!</p>}
        {chatMessages.map(message => <p key={message.id} className={message.self ? 'self' : ''}><b>{message.name}</b><span>{message.message}</span></p>)}
      </div>
      <form onSubmit={sendChat}>
        <textarea
          value={chatDraft}
          onChange={event => setChatDraft(event.target.value)}
          onKeyDown={event => {
            event.stopPropagation()
            if (event.key === 'Enter' && !event.shiftKey) {
              event.preventDefault()
              sendChat(event)
            }
          }}
          onKeyUp={event => event.stopPropagation()}
          onFocus={() => { moveInput.current = { x: 0, z: 0 } }}
          rows={1}
          maxLength={180}
          autoComplete="off"
          enterKeyHint="send"
          placeholder="พิมพ์ข้อความ... (Enter ส่ง · Shift+Enter ขึ้นบรรทัดใหม่)"
          aria-label="พิมพ์ข้อความแชต"
        />
        <button type="submit" disabled={!chatDraft.trim()}>ส่ง</button>
      </form>
    </section>}

    <div className="location-hud">📍 {position.x.toFixed(0)}, {position.z.toFixed(0)} · สำรวจโลก</div>
    <div className="quick-actions">
      <button onClick={() => setModal('phrases')}>🗣️ พูดประโยค</button>
      <button onClick={() => setModal('gestures')}>🙋 ท่าทาง 4 แบบ</button>
      <button onClick={() => setModal('modes')}>📚 ฝึก 8 แบบ</button>
    </div>
    <div className="toast">{toast}</div>

    {place && <TaskModal place={place} onClose={() => setPlace(null)} onReward={reward} profile={profile} />}

    {modal === 'phrases' && <div className="overlay"><div className="place-card">
      <button className="x-button" onClick={() => setModal('')}>×</button>
      <h2>🗣️ ประโยคสำเร็จรูป</h2><p className="place-desc">กดเพื่อฟังเสียงและฝึกพูดตาม</p>
      <div className="phrase-grid">{phrases.map(t => <button key={t} onClick={() => { speak(t, 0.88, voiceGender); sfx('tap'); const channel=channelRef.current; const userId=onlineUserId.current; const speechAt=Date.now(); if(channel && userId) channel.send({ type:'broadcast', event:'player-speech', payload:{ userId, name:profile.name || 'นักผจญภัย', text:t, speechAt, voiceGender } }); setSpeech(t); window.setTimeout(() => setSpeech(''), 4200) }}>🔊 {t}</button>)}</div>
    </div></div>}

    {modal === 'gestures' && <div className="overlay"><div className="place-card">
      <button className="x-button" onClick={() => setModal('')}>×</button>
      <h2>🙋 ท่าทางตัวละคร</h2>
      <p className="place-desc">เลือกเฉพาะท่าที่ตัวละครแสดงได้จริง และผู้เล่นอื่นจะเห็นเมื่อเชื่อมระบบออนไลน์</p>
      <div className="gesture-grid">{gestures.map(g => <button key={g.action} onClick={() => { triggerGesture(g.action); setModal(''); notify(`ท่าทาง: ${g.name}`) }}>{g.icon} {g.name}</button>)}</div>
    </div></div>}

    {modal === 'modes' && <div className="overlay"><div className="place-card">
      <button className="x-button" onClick={() => setModal('')}>×</button>
      <h2>📚 โหมดฝึกภาษาไทย 8 แบบ</h2>
      <div className="mode-grid standalone">{modes.map(m => <button key={m.id} onClick={() => { setModal(''); setPlace(places.find(p => p.id === 'tutor')) }}><span>{m.icon}</span><b>{m.name}</b><small>{m.desc}</small></button>)}</div>
    </div></div>}

    <div className="mobile-actions">{places.slice(0, 5).map(p => <button key={p.id} onClick={() => setPlace(p)}>{p.emoji}</button>)}</div>
  </main>
}

export default App
