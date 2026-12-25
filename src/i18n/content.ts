// Every visible word on the page, in English and Bahasa Indonesia.
// Public copy only: no employer, client or vendor names, no internal hosts.

export type Lang = 'en' | 'id';

export interface Step {
  label: string;
  detail: string;
}

export interface Link {
  label: string;
  href: string;
}

export interface Shot {
  src: string;
  alt: string;
}

export interface Stage {
  name: string;
  steps: Step[];
}

export interface Outcome {
  value: string;
  unit: string;
  label: string;
}

export interface Metric {
  value: string;
  label: string;
}

export interface CaseStudy {
  id: string;
  outcome: Outcome;
  scale: Metric;
  before?: string;
  after?: string;
  tag: string;
  /** The system's plain name. */
  title: string;
  /** The headline: the result in one line. */
  hook: string;
  summary: string;
  points: string[];
  stack: string[];
  links: Link[];
  shots?: Shot[];
  stages?: Stage[];
}

export type ProjectGroup = 'fleet' | 'ai' | 'platform' | 'web';

export interface Project {
  group: ProjectGroup;
  name: string;
  kind: string;
  what: string;
  /** Picture in /media/shots, named after its set. */
  shot: string;
  href?: string;
}

export const EMAIL = 'ridzkyguntur12@gmail.com';
export const LINKEDIN = 'https://id.linkedin.com/in/ridzky-guntur-nuriawan-10346a1bb';
export const GITHUB = 'https://github.com/ridzkyyy';

const STACK = {
  fleet: ['Java 17', 'Spring Boot', 'Kafka', 'Python asyncio', 'PostgreSQL', 'Redis', 'ClickHouse'],
  pipeline: ['Rust', 'Java 17', 'Netty', 'Kafka', 'Redis', 'ClickHouse'],
  hub: ['Java 21', 'Spring Boot', 'Netty', 'PostgreSQL', 'MQTT', 'React', 'Rust'],
  video: ['Java 21', 'Spring Boot', 'Netty', 'JT/T 808 and 1078', 'MQTT', 'React'],
  registry: ['Next.js 16', 'TypeScript', 'Go', 'PostgreSQL', 'Playwright'],
  rekap: ['React 19', 'TypeScript', 'Supabase', 'Playwright', 'CI/CD'],
};

const REKAP_URL = 'https://rekapmbg.id';
const MCP_LAB_URL = 'https://mcp-lab.vercel.app';
const FLEET_MCP_URL = 'https://fleet-mcp.vercel.app';

const en = {
  nav: { work: 'Work', projects: 'Projects', about: 'About', contact: 'Contact', switchTo: 'Baca dalam Bahasa Indonesia', cta: 'Email me' },
  hero: {
    word: 'RIDZKY',
    name: 'Ridzky Guntur Nuriawan',
    role: 'Technical project manager and backend engineer',
    intro: 'I build the systems that keep mine trucks and road fleets on the map: GPS tracking, dashcams and fatigue alarms. I work from Jakarta and take remote work.',
    statement: ['My platforms save ', 'about $240k a year', ' in software rent.'],
    estimate: 'Estimated from licence prices and fleet size.',
    primary: 'Email me',
    secondary: 'See the work',
  },
  work: {
    view: 'Read the story',
    back: 'Back to all work',
    problem: 'The problem',
    result: 'What changed',
    did: 'What I did',
    approach: 'How it works',
    next: 'Next',
    private: 'This system is private. I can show it to you on a call.',
    stageHint: 'Parts of the system',
    items: [
      {
        id: 'fleet',
        tag: 'I led it and wrote code',
        title: 'Fleet tracking platform',
        hook: '19,000 trackers and no rented platform',
        summary: 'A truck speeds, leaves its route or loses power. The dispatcher sees it on the map and gets an alert.',
        outcome: { value: '~$19k', unit: 'a month', label: 'in device licences we stopped paying' },
        scale: { value: '19,000', label: 'devices on the platform' },
        before: 'Every tracker ran on a rented platform that charged about $1 per device each month. More trucks meant a bigger bill.',
        after: 'The whole fleet runs on a gateway, an event pipeline and a platform that we own.',
        points: [
          'Built the gateway that reads raw tracker data. Nine rules throw out bad GPS points before anyone sees them.',
          'Built the Kafka pipeline that keeps each vehicle in order and checks for speeding, geofence and harsh driving.',
          'Built the core that draws trips along real roads, writes the reports and feeds the control room live.',
        ],
        stack: STACK.fleet,
        links: [],
        stages: [
          {
            name: 'Gateway',
            steps: [
              { label: 'Connect', detail: 'The tracker opens a connection and sends its IMEI.' },
              { label: 'Decode', detail: 'Three binary formats become one.' },
              { label: 'Filter', detail: 'Jumps, jitter and impossible speeds are dropped.' },
              { label: 'Pass on', detail: 'Clean points go into a queue with a fixed limit.' },
            ],
          },
          {
            name: 'Events',
            steps: [
              { label: 'Receive', detail: 'Kafka keeps the points of one vehicle in order.' },
              { label: 'Check', detail: 'Geofence, speeding, harsh driving, jamming, power cut.' },
              { label: 'Record', detail: 'Events are stored in batches and can be replayed.' },
              { label: 'Alert', detail: 'The dispatcher gets a live push.' },
            ],
          },
          {
            name: 'Platform',
            steps: [
              { label: 'Now', detail: 'The last position of every device stays in memory.' },
              { label: 'History', detail: 'PostgreSQL for daily use, ClickHouse for the archive.' },
              { label: 'Trips', detail: 'Points are matched to roads and gaps are checked.' },
              { label: 'Control room', detail: 'Maps and reports over REST and WebSocket.' },
            ],
          },
        ],
      },
      {
        id: 'pipeline',
        tag: 'In a parallel run since December 2026',
        title: 'Tracker pipeline rebuild',
        hook: 'Save first, confirm second',
        summary: 'A tracker deletes its data once the server says OK. The new pipeline only says OK after the data is stored.',
        outcome: { value: '226 / 226', unit: 'test sessions', label: 'where the Rust relay answered exactly like the Python original' },
        scale: { value: '2 decoders', label: 'get the same live data, so we can compare them' },
        before: 'The old server confirmed data even when saving it had failed. The tracker deleted its copy and the position was gone.',
        after: 'If the database goes down, positions wait in Kafka. They arrive late, but they arrive.',
        points: [
          'Rewrote the device relay from Python to Rust and replayed test sessions until both gave the same answers.',
          'Built a new decoder with the same output as the old server, so the apps behind it need no changes.',
          'Sent every live message to both decoders. The old one goes off only when the comparison is clean.',
        ],
        stack: STACK.pipeline,
        links: [],
        stages: [
          {
            name: 'One GPS point',
            steps: [
              { label: 'Relay', detail: 'A Rust service holds the connection and copies each message.' },
              { label: 'Decode', detail: 'Three tracker protocols become one format.' },
              { label: 'Kafka', detail: 'The point is stored. Only now does the tracker get its OK.' },
              { label: 'ClickHouse', detail: 'History is written in batches, apart from the live map.' },
            ],
          },
        ],
      },
      {
        id: 'hub',
        tag: 'I led it and wrote code',
        title: 'Telematics hub',
        hook: '73 protocols in, one format out',
        summary: 'Every tracker brand speaks its own protocol. The hub reads them all and gives every app the same clean data.',
        outcome: { value: '~Rp18M', unit: 'a month', label: 'for a hosted hub we no longer need' },
        scale: { value: '73', label: 'tracker protocols, four of them proven on real devices so far' },
        before: 'All device data passed through a hosted hub that cost about Rp18 million a month.',
        after: 'We run our own hub on our own servers. That is about Rp216 million a year we keep.',
        points: [
          'Built the gateway and the decoders, and tested them against sample packets for each protocol.',
          'Made rules, zones, data changes and webhooks editable on screen, with no code and no deploy.',
          'Put raw packets, decoded messages and delivery logs side by side, so a fault can be traced in one place.',
        ],
        stack: STACK.hub,
        links: [],
      },
      {
        id: 'video',
        tag: 'I led it and wrote code',
        title: 'Dashcam platform',
        hook: 'Three camera platforms became one',
        summary: 'Live video, alarms and proof from every dashcam brand on one screen.',
        outcome: { value: '~$5', unit: 'per licence', label: 'we stopped buying, on projects of around 1,000 vehicles' },
        scale: { value: '3 to 1', label: 'vendor platforms replaced by one' },
        before: 'Dashcams were split across three vendor platforms. Each had its own licence, and we could not check how any of them read the data.',
        after: 'One gateway and one media server handle every brand, and we can check every step ourselves.',
        points: [
          'Gathered clips, photos, old footage, audio, routes and intercom calls into one evidence page.',
          'Recognised drivers from cabin photos, so attendance fills itself in.',
          'Sent settings and firmware to dashcams from the office, so nobody has to visit the truck.',
        ],
        stack: STACK.video,
        links: [],
      },
      {
        id: 'registry',
        tag: 'Internal product, I led it and wrote code',
        title: 'Device registry',
        hook: 'One page for every device',
        summary: 'Look up a device and see where it is installed, which SIM it holds, who signed for it and when it renews.',
        outcome: { value: '5', unit: 'teams', label: 'work from the same page, presales and stock included' },
        scale: { value: '770+', label: 'pull requests merged since September 2026' },
        before: 'Five teams kept five sets of spreadsheets. A simple question such as "where is this device?" took a round of messages.',
        after: 'All five teams open the same page and see the same answer.',
        points: [
          'Joined data from several tracking platforms and old files into one record per device.',
          'Added renewal lists for 30, 60 and 90 days, phone inspections, and handovers that need a signed scan to close.',
          'Added an AI agent that answers questions about the data and cannot change it.',
        ],
        stack: STACK.registry,
        links: [],
      },
      {
        id: 'rekap',
        tag: 'My own product, live',
        title: 'rekapmbg.id',
        hook: 'School meals, counted to the last rupiah',
        summary: "Software that runs kitchens for MBG, Indonesia's free school meal program.",
        outcome: { value: '1', unit: 'person', label: 'designed it, built it and sold it' },
        scale: { value: '84+', label: 'pull requests to production' },
        points: [
          'Designed, built and sold it on my own.',
          'Put buying, cooking, delivery, finance and government reports in one place.',
          'Covered it with end-to-end tests, because the finance numbers must match to the rupiah.',
        ],
        stack: STACK.rekap,
        links: [{ label: 'Open rekapmbg.id', href: REKAP_URL }],
        shots: [
          { src: '/media/rekapmbg-hero.jpg', alt: 'rekapmbg.id landing page with a dashboard preview' },
          { src: '/media/rekapmbg-features.jpg', alt: 'rekapmbg.id overview of its operations modules' },
        ],
      },
    ] as CaseStudy[],
  },
  projects: {
    title: 'More things I built',
    filters: { all: 'All', fleet: 'Mines and fleets', ai: 'AI', platform: 'Backend', web: 'Web' },
    items: [
      { group: 'ai', name: 'MCP Lab', kind: 'Open source, live', what: 'Postman for MCP servers. Connect one, pick a tool, fill in the form and run it in the browser.', href: MCP_LAB_URL, shot: 'mcp-lab' },
      { group: 'ai', name: 'fleet-mcp', kind: 'Open source, live', what: 'Lets an AI agent ask where the trucks are. It comes with a simulated fleet, so you can try it right away.', href: FLEET_MCP_URL, shot: 'fleet-mcp' },
      { group: 'ai', name: 'Driver fatigue check', shot: 'fatigue', kind: 'Computer vision', what: 'Looks at the dashcam clip behind each fatigue alarm and marks the false ones, so operators can deal with the real ones.' },
      { group: 'ai', name: 'Mine safety console', shot: 'safety', kind: 'Dashboard', what: 'Operators check alarms, watch the clip and call the driver. Every call is recorded and tied to its alarm.' },
      { group: 'fleet', name: 'Mine control room', shot: 'control', kind: 'Live map', what: 'All haul trucks in the pit on one map, drawn for a dark room and a big screen.' },
      { group: 'fleet', name: 'Mine idle map', shot: 'idle', kind: 'Dashboard', what: 'Shows where trucks wait with the engine on, zone by zone, on top of a drone photo of the pit.' },
      { group: 'fleet', name: 'Payload tablet', shot: 'payload', kind: 'Android, works offline', what: 'Reads the load sensors in an excavator cab and syncs when the signal comes back.' },
      { group: 'fleet', name: 'Payload trips', shot: 'haul', kind: 'Web app', what: 'Every haul on a timeline, with the average load the truck carried.' },
      { group: 'fleet', name: 'Support vehicle tracker', shot: 'support', kind: 'Live map', what: 'Live map and replay for the support vehicles of a mine, from both dashcam and GPS data.' },
      { group: 'fleet', name: 'Dashcam console', shot: 'console', kind: 'Web and mobile', what: 'A custom front end for a video telematics server.' },
      { group: 'fleet', name: 'Palm oil harvest map', shot: 'harvest', kind: 'Prototype', what: 'Harvest blocks, crews and trucks on one map, with the profit of each block.' },
      { group: 'platform', name: 'Alarm delivery', shot: 'alarm', kind: 'Backend service', what: 'Sends confirmed safety alarms to the mine owner and retries until every row is stored.' },
      { group: 'platform', name: 'CAN bus decoder', shot: 'canbus', kind: 'Command line tool', what: 'Reads engine data from trucks and heavy equipment. It supports J1939, DBC and OBD-II.' },
      { group: 'platform', name: 'Trip and idle engine', shot: 'trips', kind: 'Data engineering', what: 'Turns raw GPS points into trips and idle time. It can run twice on the same data without making duplicates.' },
      { group: 'platform', name: 'Data bridges', shot: 'bridges', kind: 'Backend services', what: 'Small services that carry telemetry between trackers, databases and partner APIs.' },
      { group: 'web', name: 'Office records', shot: 'office', kind: 'Web app', what: 'Letters, archive search and an asset list for a government office.' },
      { group: 'web', name: 'Wedding invitation and photobooth', shot: 'wedding', kind: 'Personal', what: 'I built the invitation for my own wedding, and a photobooth that printed photo strips for the guests.' },
    ] as Project[],
  },
  impact: {
    title: 'Results',
    items: [
      { v: '~$240k', k: 'a year saved by leaving rented fleet and hub platforms' },
      { v: '50%', k: 'faster report processing after automation' },
      { v: '400%', k: 'faster monitoring of new facilities' },
      { v: '>90%', k: 'accuracy in the order forecasts I supported' },
    ],
  },
  about: {
    title: 'I sit between the pit and the code',
    text: [
      'A dispatcher tells me a truck vanished from the map. I find out why, write the spec, build part of the fix and stay until it works on real trucks.',
      'Lately I spend my spare hours on MCP tools, computer vision and AI agents that can read company data without breaking it.',
    ],
    facts: [
      { k: 'Role', v: 'Technical project manager, GPS tracking and fleets' },
      { k: 'Location', v: 'Jakarta, Indonesia (UTC+7)' },
      { k: 'Published', v: 'Jurnal Algoritma, sales analytics with a moving average' },
    ],
    toolbox: [
      { k: 'Backend', v: 'Java and Spring Boot, Rust, Python, Go, TypeScript' },
      { k: 'Data', v: 'PostgreSQL, Redis, ClickHouse, Kafka, MQTT' },
      { k: 'Frontend', v: 'React, Next.js, three.js' },
      { k: 'Delivery', v: 'Docker, GitHub Actions, Jenkins, Grafana, Playwright' },
    ],
  },
  contact: {
    title: 'Trucks giving you trouble?',
    text: 'Tell me what breaks. I will tell you how I would fix it.',
  },
  footer: { copy: '© 2026 Ridzky Guntur Nuriawan' },
};

export type Content = typeof en;

const base = (key: string): CaseStudy => en.work.items.find((item) => item.id === key) as CaseStudy;

const id: Content = {
  nav: { work: 'Karya', projects: 'Proyek', about: 'Tentang', contact: 'Kontak', switchTo: 'Read in English', cta: 'Email saya' },
  hero: {
    word: 'RIDZKY',
    name: 'Ridzky Guntur Nuriawan',
    role: 'Technical project manager dan backend engineer',
    intro: 'Saya membangun sistem yang memantau truk tambang dan armada jalan raya: GPS, dashcam dan alarm kelelahan. Saya tinggal di Jakarta dan menerima kerja remote.',
    statement: ['Platform buatan saya menghemat ', 'sekitar Rp4 miliar setahun', ' dari biaya sewa software.'],
    estimate: 'Perkiraan dari harga lisensi dan jumlah armada.',
    primary: 'Email saya',
    secondary: 'Lihat karyanya',
  },
  work: {
    view: 'Baca ceritanya',
    back: 'Kembali ke semua karya',
    problem: 'Masalahnya',
    result: 'Yang berubah',
    did: 'Yang saya kerjakan',
    approach: 'Cara kerjanya',
    next: 'Berikutnya',
    private: 'Sistem ini tertutup. Saya bisa menunjukkannya lewat panggilan.',
    stageHint: 'Bagian sistem',
    items: [
      {
        ...base('fleet'),
        tag: 'Saya pimpin dan ikut menulis kodenya',
        title: 'Platform pelacakan armada',
        hook: '19.000 tracker, tanpa sewa platform',
        summary: 'Truk ngebut, keluar rute atau listriknya terputus. Dispatcher langsung melihatnya di peta dan menerima peringatan.',
        outcome: { value: '~$19rb', unit: 'per bulan', label: 'biaya lisensi perangkat yang tidak lagi kami bayar' },
        scale: { value: '19.000', label: 'perangkat di platform' },
        before: 'Semua tracker berjalan di platform sewaan dengan tarif sekitar $1 per perangkat per bulan. Makin banyak truk, makin besar tagihannya.',
        after: 'Seluruh armada kini berjalan di gateway, pipeline event dan platform milik sendiri.',
        points: [
          'Membangun gateway yang membaca data mentah tracker. Sembilan aturan membuang titik GPS yang salah sebelum sampai ke pengguna.',
          'Membangun pipeline Kafka yang menjaga urutan data tiap kendaraan serta memeriksa kecepatan, geofence dan cara mengemudi.',
          'Membangun inti platform yang menggambar perjalanan sesuai jalan, membuat laporan dan mengirim data langsung ke ruang kendali.',
        ],
        stages: [
          {
            name: 'Gateway',
            steps: [
              { label: 'Tersambung', detail: 'Tracker membuka koneksi dan mengirim IMEI.' },
              { label: 'Dibaca', detail: 'Tiga format biner diubah menjadi satu.' },
              { label: 'Disaring', detail: 'Lompatan posisi dan kecepatan mustahil dibuang.' },
              { label: 'Diteruskan', detail: 'Titik yang bersih masuk ke antrean yang dibatasi.' },
            ],
          },
          {
            name: 'Event',
            steps: [
              { label: 'Diterima', detail: 'Kafka menjaga urutan data tiap kendaraan.' },
              { label: 'Diperiksa', detail: 'Geofence, kecepatan, cara mengemudi, jamming, listrik putus.' },
              { label: 'Dicatat', detail: 'Event disimpan per batch dan bisa diputar ulang.' },
              { label: 'Dikabarkan', detail: 'Dispatcher langsung menerima peringatan.' },
            ],
          },
          {
            name: 'Platform',
            steps: [
              { label: 'Sekarang', detail: 'Posisi terakhir tiap perangkat disimpan di memori.' },
              { label: 'Riwayat', detail: 'PostgreSQL untuk harian, ClickHouse untuk arsip.' },
              { label: 'Perjalanan', detail: 'Titik dicocokkan ke jalan dan celahnya diperiksa.' },
              { label: 'Ruang kendali', detail: 'Peta dan laporan lewat REST dan WebSocket.' },
            ],
          },
        ],
      },
      {
        ...base('pipeline'),
        tag: 'Uji paralel sejak Desember 2026',
        title: 'Pipeline tracker baru',
        hook: 'Simpan dulu, baru bilang OK',
        summary: 'Tracker menghapus datanya begitu server bilang OK. Pipeline baru hanya bilang OK setelah data benar-benar tersimpan.',
        outcome: { value: '226 / 226', unit: 'sesi uji', label: 'dijawab relay Rust persis seperti versi Python aslinya' },
        scale: { value: '2 decoder', label: 'menerima data langsung yang sama untuk dibandingkan' },
        before: 'Server lama tetap bilang OK walaupun gagal menyimpan. Tracker menghapus salinannya, dan posisi itu hilang.',
        after: 'Kalau database mati, posisi menunggu di Kafka. Datanya terlambat, tetapi tetap sampai.',
        points: [
          'Menulis ulang relay perangkat dari Python ke Rust, lalu memutar ulang sesi uji sampai jawaban keduanya sama.',
          'Membangun decoder baru dengan keluaran yang sama seperti server lama, sehingga aplikasi di belakangnya tidak perlu diubah.',
          'Mengirim setiap pesan ke dua decoder. Yang lama baru dimatikan setelah hasil perbandingannya bersih.',
        ],
        stages: [
          {
            name: 'Satu titik GPS',
            steps: [
              { label: 'Relay', detail: 'Layanan Rust menjaga koneksi dan menyalin setiap pesan.' },
              { label: 'Decoder', detail: 'Tiga protokol tracker diubah menjadi satu format.' },
              { label: 'Kafka', detail: 'Titik disimpan. Baru setelah itu tracker menerima OK.' },
              { label: 'ClickHouse', detail: 'Riwayat ditulis per batch, terpisah dari peta langsung.' },
            ],
          },
        ],
      },
      {
        ...base('hub'),
        tag: 'Saya pimpin dan ikut menulis kodenya',
        title: 'Hub telematika',
        hook: '73 protokol masuk, satu format keluar',
        summary: 'Tiap merek tracker punya protokol sendiri. Hub ini membaca semuanya dan memberi setiap aplikasi data yang seragam.',
        outcome: { value: '~Rp18 jt', unit: 'per bulan', label: 'untuk hub sewaan yang tidak lagi kami butuhkan' },
        scale: { value: '73', label: 'protokol tracker, empat di antaranya sudah terbukti di perangkat nyata' },
        before: 'Semua data perangkat melewati hub sewaan dengan biaya sekitar Rp18 juta per bulan.',
        after: 'Hub kini milik sendiri dan berjalan di server sendiri. Hematnya sekitar Rp216 juta setahun.',
        points: [
          'Membangun gateway dan decoder, lalu mengujinya dengan contoh paket dari tiap protokol.',
          'Membuat aturan, zona, pengolahan data dan webhook bisa diatur dari layar, tanpa kode dan tanpa deploy.',
          'Menampilkan paket mentah, hasil baca dan log pengiriman berdampingan, sehingga gangguan bisa dilacak di satu tempat.',
        ],
      },
      {
        ...base('video'),
        tag: 'Saya pimpin dan ikut menulis kodenya',
        title: 'Platform dashcam',
        hook: 'Tiga platform kamera jadi satu',
        summary: 'Video langsung, alarm dan bukti dari semua merek dashcam di satu layar.',
        outcome: { value: '~$5', unit: 'per lisensi', label: 'yang tidak lagi kami beli, pada proyek sekitar 1.000 kendaraan' },
        scale: { value: '3 jadi 1', label: 'platform vendor yang digantikan' },
        before: 'Dashcam tersebar di tiga platform vendor. Lisensinya masing-masing, dan kami tidak bisa memeriksa cara mereka membaca data.',
        after: 'Satu gateway dan satu media server menangani semua merek, dan setiap langkahnya bisa kami periksa sendiri.',
        points: [
          'Mengumpulkan klip, foto, rekaman lama, audio, rute dan panggilan interkom di satu halaman bukti.',
          'Mengenali pengemudi dari foto kabin, sehingga absensi terisi sendiri.',
          'Mengirim pengaturan dan firmware ke dashcam dari kantor, tanpa perlu mendatangi truknya.',
        ],
      },
      {
        ...base('registry'),
        tag: 'Produk internal, saya pimpin dan ikut menulis kodenya',
        title: 'Registry perangkat',
        hook: 'Satu halaman untuk tiap perangkat',
        summary: 'Cari satu perangkat, langsung terlihat dipasang di mana, pakai SIM apa, siapa yang menerima dan kapan diperpanjang.',
        outcome: { value: '5', unit: 'tim', label: 'bekerja dari halaman yang sama, termasuk presales dan stok' },
        scale: { value: '770+', label: 'pull request digabung sejak September 2026' },
        before: 'Lima tim memegang spreadsheet masing-masing. Pertanyaan sederhana seperti "perangkat ini ada di mana?" harus ditanyakan ke banyak orang.',
        after: 'Kelima tim membuka halaman yang sama dan melihat jawaban yang sama.',
        points: [
          'Menggabungkan data dari beberapa platform pelacakan dan file lama menjadi satu catatan per perangkat.',
          'Menambahkan daftar perpanjangan 30, 60 dan 90 hari, inspeksi lewat HP, dan serah terima yang baru selesai setelah ada pindaian bertanda tangan.',
          'Menambahkan agen AI yang menjawab pertanyaan soal data dan tidak bisa mengubahnya.',
        ],
      },
      {
        ...base('rekap'),
        tag: 'Produk saya sendiri, sudah dipakai',
        hook: 'Makan gratis, tercatat sampai rupiah terakhir',
        summary: 'Software untuk menjalankan dapur program Makan Bergizi Gratis (MBG).',
        outcome: { value: '1', unit: 'orang', label: 'yang merancang, membangun dan menjualnya' },
        scale: { value: '84+', label: 'pull request sampai produksi' },
        points: [
          'Saya rancang, bangun dan jual sendiri.',
          'Belanja, produksi dapur, pengiriman, keuangan dan laporan ke pemerintah ada di satu tempat.',
          'Dilengkapi tes end-to-end, karena angka keuangannya harus cocok sampai rupiah terakhir.',
        ],
        links: [{ label: 'Buka rekapmbg.id', href: REKAP_URL }],
        shots: [
          { src: '/media/rekapmbg-hero.jpg', alt: 'Halaman depan rekapmbg.id dengan pratinjau dashboard' },
          { src: '/media/rekapmbg-features.jpg', alt: 'Ringkasan modul operasional rekapmbg.id' },
        ],
      },
    ],
  },
  projects: {
    title: 'Yang juga saya bangun',
    filters: { all: 'Semua', fleet: 'Tambang dan armada', ai: 'AI', platform: 'Backend', web: 'Web' },
    items: [
      { group: 'ai', name: 'MCP Lab', kind: 'Open source, bisa dicoba', what: 'Postman untuk server MCP. Sambungkan server, pilih tool, isi form, lalu jalankan di browser.', href: MCP_LAB_URL, shot: 'mcp-lab' },
      { group: 'ai', name: 'fleet-mcp', kind: 'Open source, bisa dicoba', what: 'Agen AI bisa bertanya di mana posisi truk. Sudah ada armada simulasi, jadi bisa langsung dicoba.', href: FLEET_MCP_URL, shot: 'fleet-mcp' },
      { group: 'ai', name: 'Pemeriksa kelelahan sopir', shot: 'fatigue', kind: 'Computer vision', what: 'Memeriksa klip dashcam di balik tiap alarm kelelahan dan menandai yang palsu, supaya operator fokus ke yang benar.' },
      { group: 'ai', name: 'Konsol keselamatan tambang', shot: 'safety', kind: 'Dashboard', what: 'Operator memeriksa alarm, menonton klipnya dan menelepon sopir. Setiap panggilan direkam dan terhubung ke alarmnya.' },
      { group: 'fleet', name: 'Ruang kendali tambang', shot: 'control', kind: 'Peta langsung', what: 'Semua haul truck di pit dalam satu peta, dirancang untuk ruangan gelap dan layar besar.' },
      { group: 'fleet', name: 'Peta idle tambang', shot: 'idle', kind: 'Dashboard', what: 'Menunjukkan di zona mana truk menunggu dengan mesin menyala, di atas foto drone area pit.' },
      { group: 'fleet', name: 'Tablet payload', shot: 'payload', kind: 'Android, bisa offline', what: 'Membaca sensor muatan di kabin ekskavator dan mengirim datanya saat sinyal kembali.' },
      { group: 'fleet', name: 'Trip payload', shot: 'haul', kind: 'Web app', what: 'Setiap angkutan di satu linimasa, lengkap dengan rata-rata muatan truknya.' },
      { group: 'fleet', name: 'Pelacak unit support', shot: 'support', kind: 'Peta langsung', what: 'Peta langsung dan putar ulang untuk kendaraan support tambang, dari data dashcam dan GPS.' },
      { group: 'fleet', name: 'Konsol dashcam', shot: 'console', kind: 'Web dan mobile', what: 'Tampilan khusus di atas server video telematika.' },
      { group: 'fleet', name: 'Peta panen sawit', shot: 'harvest', kind: 'Prototipe', what: 'Blok panen, regu dan truk dalam satu peta, dengan laba tiap blok.' },
      { group: 'platform', name: 'Pengirim alarm', shot: 'alarm', kind: 'Layanan backend', what: 'Mengirim alarm keselamatan yang sudah dikonfirmasi ke pemilik tambang, dan mengulang sampai setiap baris tersimpan.' },
      { group: 'platform', name: 'Decoder CAN bus', shot: 'canbus', kind: 'Tool command line', what: 'Membaca data mesin truk dan alat berat. Mendukung J1939, DBC dan OBD-II.' },
      { group: 'platform', name: 'Mesin trip dan idle', shot: 'trips', kind: 'Data engineering', what: 'Mengubah titik GPS mentah menjadi trip dan waktu idle. Aman dijalankan dua kali tanpa membuat data ganda.' },
      { group: 'platform', name: 'Jembatan data', shot: 'bridges', kind: 'Layanan backend', what: 'Layanan kecil yang membawa telemetri antara tracker, database dan API mitra.' },
      { group: 'web', name: 'Arsip kantor', shot: 'office', kind: 'Web app', what: 'Surat, pencarian arsip dan daftar aset untuk kantor pemerintah.' },
      { group: 'web', name: 'Undangan nikah dan photobooth', shot: 'wedding', kind: 'Pribadi', what: 'Undangan untuk pernikahan saya sendiri, dan photobooth yang mencetak strip foto untuk para tamu.' },
    ],
  },
  impact: {
    title: 'Hasilnya',
    items: [
      { v: '~Rp4 miliar', k: 'hemat per tahun setelah lepas dari platform armada dan hub sewaan' },
      { v: '50%', k: 'lebih cepat memproses laporan setelah otomasi' },
      { v: '400%', k: 'lebih cepat memantau fasilitas baru' },
      { v: '>90%', k: 'akurasi forecast order yang saya bantu' },
    ],
  },
  about: {
    title: 'Saya bekerja di antara pit dan kode',
    text: [
      'Dispatcher bilang ada truk yang hilang dari peta. Saya cari penyebabnya, tulis spesifikasinya, kerjakan sebagian perbaikannya, dan ikut sampai berjalan di truk sungguhan.',
      'Belakangan ini waktu luang saya habis untuk tool MCP, computer vision dan agen AI yang bisa membaca data perusahaan tanpa merusaknya.',
    ],
    facts: [
      { k: 'Peran', v: 'Technical project manager, GPS tracking dan armada' },
      { k: 'Lokasi', v: 'Jakarta, Indonesia (UTC+7)' },
      { k: 'Publikasi', v: 'Jurnal Algoritma, analitik penjualan dengan moving average' },
    ],
    toolbox: [
      { k: 'Backend', v: 'Java dan Spring Boot, Rust, Python, Go, TypeScript' },
      { k: 'Data', v: 'PostgreSQL, Redis, ClickHouse, Kafka, MQTT' },
      { k: 'Frontend', v: 'React, Next.js, three.js' },
      { k: 'Delivery', v: 'Docker, GitHub Actions, Jenkins, Grafana, Playwright' },
    ],
  },
  contact: {
    title: 'Armadanya lagi bermasalah?',
    text: 'Ceritakan apa yang rusak. Saya jelaskan cara saya membereskannya.',
  },
  footer: { copy: '© 2026 Ridzky Guntur Nuriawan' },
};

export const CONTENT: Record<Lang, Content> = { en, id };
