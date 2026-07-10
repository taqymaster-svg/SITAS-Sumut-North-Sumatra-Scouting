const path = require('path');
const fs = require('fs');
const Database = require('better-sqlite3');
const bcrypt = require('bcryptjs');
const config = require('./config');

// Gunakan database in-memory saat menjalankan test agar setiap test suite terisolasi.
const dbFile = process.env.NODE_ENV === 'test' ? ':memory:' : config.dbFile;

if (dbFile !== ':memory:') {
  const dir = path.dirname(dbFile);
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
}

const db = new Database(dbFile);
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

db.exec(`
CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'Scout Lapangan',
  status TEXT NOT NULL DEFAULT 'Aktif',
  reset_token TEXT,
  reset_token_expires INTEGER,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS refresh_tokens (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  token TEXT NOT NULL UNIQUE,
  expires_at INTEGER NOT NULL,
  revoked INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS athletes (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  gender TEXT NOT NULL,
  age INTEGER NOT NULL,
  sport TEXT NOT NULL,
  region TEXT NOT NULL,
  height INTEGER,
  weight INTEGER,
  status TEXT NOT NULL DEFAULT 'Aktif',
  photo TEXT,
  medical_notes TEXT,
  run30m REAL,
  vertical_jump INTEGER,
  vo2max INTEGER,
  sessions INTEGER,
  duration INTEGER,
  discipline INTEGER,
  mental INTEGER,
  leadership INTEGER,
  focus INTEGER,
  adaptability INTEGER,
  created_by INTEGER REFERENCES users(id),
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS achievements (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  athlete_id INTEGER NOT NULL REFERENCES athletes(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  type TEXT NOT NULL,
  year INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS tournaments (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  date TEXT NOT NULL,
  location TEXT NOT NULL,
  sport TEXT NOT NULL,
  level TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS audit_log (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER REFERENCES users(id),
  action TEXT NOT NULL,
  entity TEXT NOT NULL,
  entity_id INTEGER,
  detail TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
`);

function seedIfEmpty() {
  const userCount = db.prepare('SELECT COUNT(*) AS c FROM users').get().c;
  if (userCount > 0) return;

  const hash = bcrypt.hashSync('Admin123!', config.bcryptSaltRounds);
  const insertUser = db.prepare(
    `INSERT INTO users (name, email, password_hash, role, status) VALUES (?,?,?,?,?)`
  );
  insertUser.run('Dr. Rahmad Hidayat', 'rahmad.h@sumut.go.id', hash, 'Admin Sistem', 'Aktif');
  insertUser.run('Siti Aminah, M.Pd', 'siti.aminah@sitas.id', hash, 'Koordinator Regional', 'Aktif');
  insertUser.run('Budi Santoso', 'budi.scout@sitas.id', hash, 'Scout Lapangan', 'Ditangguhkan');

  const insertAthlete = db.prepare(`
    INSERT INTO athletes (name, gender, age, sport, region, height, weight, status, photo, medical_notes,
      run30m, vertical_jump, vo2max, sessions, duration, discipline, mental, leadership, focus, adaptability, created_by)
    VALUES (@name,@gender,@age,@sport,@region,@height,@weight,@status,@photo,@medical_notes,
      @run30m,@vertical_jump,@vo2max,@sessions,@duration,@discipline,@mental,@leadership,@focus,@adaptability,@created_by)
  `);
  const insertAchievement = db.prepare(
    `INSERT INTO achievements (athlete_id, title, type, year) VALUES (?,?,?,?)`
  );

  const seedAthletes = [
    {
      name: 'Rizky Ramadhan', gender: 'Laki-laki', age: 17, sport: 'Atletik', region: 'Kota Medan',
      height: 175, weight: 65, status: 'Elite', photo: 'assets/avatars/avatar_1.jpg', medical_notes: 'Cedera hamstring ringan 2024, pulih total.',
      run30m: 4.1, vertical_jump: 65, vo2max: 58, sessions: 6, duration: 120,
      discipline: 9, mental: 8, leadership: 7, focus: 8, adaptability: 8, created_by: 1,
      achievements: [{ title: 'Emas Nasional PON XX', type: 'Emas Nasional', year: 2025 }]
    },
    {
      name: 'Aisyah Putri Siregar', gender: 'Perempuan', age: 16, sport: 'Renang', region: 'Kota Binjai',
      height: 168, weight: 58, status: 'Elite', photo: 'assets/avatars/avatar_2.jpg', medical_notes: '',
      run30m: 4.8, vertical_jump: 45, vo2max: 58, sessions: 8, duration: 90,
      discipline: 10, mental: 9, leadership: 8, focus: 9, adaptability: 9, created_by: 1,
      achievements: [{ title: 'Perak Nasional KRAPNAS', type: 'Perak Nasional', year: 2024 }]
    },
    {
      name: 'Fajar Pratama', gender: 'Laki-laki', age: 18, sport: 'Bulu Tangkis', region: 'Deli Serdang',
      height: 172, weight: 63, status: 'Aktif', photo: 'assets/avatars/avatar_3.jpg', medical_notes: '',
      run30m: 4.3, vertical_jump: 55, vo2max: 50, sessions: 5, duration: 150,
      discipline: 8, mental: 7, leadership: 9, focus: 7, adaptability: 8, created_by: 2,
      achievements: [{ title: 'Emas Daerah Kejurda Sumut', type: 'Emas Daerah', year: 2025 }]
    },
    {
      name: 'Bagas Nugroho', gender: 'Laki-laki', age: 19, sport: 'Sepak Bola', region: 'Kota Medan',
      height: 178, weight: 70, status: 'Elite', photo: 'assets/avatars/avatar_4.jpg', medical_notes: '',
      run30m: 4.0, vertical_jump: 60, vo2max: 62, sessions: 7, duration: 130,
      discipline: 9, mental: 9, leadership: 8, focus: 9, adaptability: 8, created_by: 1,
      achievements: [{ title: 'Pemain Terbaik Sumut U-20', type: 'Penghargaan Daerah', year: 2025 }]
    },
    {
      name: 'Nadya Rahmawati', gender: 'Perempuan', age: 17, sport: 'Voli', region: 'Simalungun',
      height: 172, weight: 60, status: 'Aktif', photo: 'assets/avatars/avatar_5.jpg', medical_notes: '',
      run30m: 4.9, vertical_jump: 55, vo2max: 48, sessions: 6, duration: 100,
      discipline: 8, mental: 8, leadership: 7, focus: 8, adaptability: 9, created_by: 2,
      achievements: [{ title: 'Emas Voli Putri Kejurda', type: 'Emas Daerah', year: 2024 }]
    },
    {
      name: 'Hendra Kusuma', gender: 'Laki-laki', age: 20, sport: 'Tinju', region: 'Langkat',
      height: 174, weight: 67, status: 'Aktif', photo: 'assets/avatars/avatar_6.jpg', medical_notes: 'Riwayat cedera tangan kiri 2023.',
      run30m: 4.2, vertical_jump: 58, vo2max: 55, sessions: 6, duration: 110,
      discipline: 9, mental: 8, leadership: 6, focus: 9, adaptability: 7, created_by: 1,
      achievements: [{ title: 'Perunggu Nasional PORKAB', type: 'Perunggu Nasional', year: 2024 }]
    },
    {
      name: 'Siti Nur Azizah', gender: 'Perempuan', age: 15, sport: 'Senam', region: 'Kota Tebing Tinggi',
      height: 155, weight: 45, status: 'Potensial', photo: 'assets/avatars/avatar_7.jpg', medical_notes: '',
      run30m: 5.1, vertical_jump: 50, vo2max: 46, sessions: 9, duration: 80,
      discipline: 9, mental: 8, leadership: 6, focus: 10, adaptability: 9, created_by: 2,
      achievements: [{ title: 'Emas Senam Artistik Provinsi', type: 'Emas Daerah', year: 2025 }]
    },
    {
      name: 'Dika Saputra', gender: 'Laki-laki', age: 18, sport: 'Pencak Silat', region: 'Asahan',
      height: 170, weight: 62, status: 'Elite', photo: 'assets/avatars/avatar_8.jpg', medical_notes: '',
      run30m: 4.4, vertical_jump: 57, vo2max: 52, sessions: 7, duration: 120,
      discipline: 8, mental: 9, leadership: 8, focus: 8, adaptability: 8, created_by: 1,
      achievements: [{ title: 'Emas Silat Nasional', type: 'Emas Nasional', year: 2025 }, { title: 'Emas Kejurda Sumut', type: 'Emas Daerah', year: 2024 }]
    },
    {
      name: 'Rahma Fitriani', gender: 'Perempuan', age: 16, sport: 'Atletik', region: 'Kota Pematang Siantar',
      height: 162, weight: 52, status: 'Aktif', photo: 'assets/avatars/avatar_9.jpg', medical_notes: '',
      run30m: 4.6, vertical_jump: 48, vo2max: 50, sessions: 5, duration: 90,
      discipline: 7, mental: 7, leadership: 6, focus: 8, adaptability: 8, created_by: 3,
      achievements: [{ title: 'Perak Lari 100m Kejurda', type: 'Perak Daerah', year: 2025 }]
    },
    {
      name: 'Arif Hidayatullah', gender: 'Laki-laki', age: 21, sport: 'Angkat Besi', region: 'Toba',
      height: 168, weight: 75, status: 'Aktif', photo: 'assets/avatars/avatar_10.jpg', medical_notes: '',
      run30m: 4.7, vertical_jump: 45, vo2max: 48, sessions: 5, duration: 140,
      discipline: 8, mental: 7, leadership: 7, focus: 9, adaptability: 7, created_by: 1,
      achievements: [{ title: 'Emas Angkat Besi Provinsi', type: 'Emas Daerah', year: 2024 }]
    },
    {
      name: 'Putri Anggraini', gender: 'Perempuan', age: 17, sport: 'Bulu Tangkis', region: 'Kota Medan',
      height: 165, weight: 54, status: 'Elite', photo: 'assets/avatars/avatar_11.jpg', medical_notes: '',
      run30m: 4.7, vertical_jump: 50, vo2max: 53, sessions: 7, duration: 100,
      discipline: 9, mental: 9, leadership: 8, focus: 9, adaptability: 9, created_by: 1,
      achievements: [{ title: 'Perak Nasional PORKOT', type: 'Perak Nasional', year: 2025 }]
    },
    {
      name: 'Guntur Wibowo', gender: 'Laki-laki', age: 16, sport: 'Renang', region: 'Deli Serdang',
      height: 173, weight: 64, status: 'Potensial', photo: 'assets/avatars/avatar_12.jpg', medical_notes: '',
      run30m: 4.5, vertical_jump: 52, vo2max: 49, sessions: 6, duration: 85,
      discipline: 7, mental: 7, leadership: 6, focus: 7, adaptability: 8, created_by: 2,
      achievements: [{ title: 'Perunggu Renang Junior Sumut', type: 'Perunggu Daerah', year: 2025 }]
    },
    {
      name: 'Maya Sari Lubis', gender: 'Perempuan', age: 18, sport: 'Taekwondo', region: 'Mandailing Natal',
      height: 163, weight: 56, status: 'Aktif', photo: 'assets/avatars/avatar_13.jpg', medical_notes: '',
      run30m: 4.9, vertical_jump: 48, vo2max: 47, sessions: 5, duration: 95,
      discipline: 8, mental: 8, leadership: 7, focus: 8, adaptability: 7, created_by: 3,
      achievements: [{ title: 'Emas Taekwondo Provinsi', type: 'Emas Daerah', year: 2024 }]
    },
    {
      name: 'Eko Prasetyo', gender: 'Laki-laki', age: 22, sport: 'Sepak Bola', region: 'Karo',
      height: 180, weight: 72, status: 'Aktif', photo: 'assets/avatars/avatar_14.jpg', medical_notes: 'Cedera lutut ringan.',
      run30m: 4.1, vertical_jump: 62, vo2max: 60, sessions: 6, duration: 120,
      discipline: 8, mental: 8, leadership: 9, focus: 8, adaptability: 8, created_by: 1,
      achievements: [{ title: 'Gol Terbanyak Liga Pelajar Sumut', type: 'Penghargaan Daerah', year: 2024 }]
    },
    {
      name: 'Lila Kusumawati', gender: 'Perempuan', age: 15, sport: 'Renang', region: 'Kota Binjai',
      height: 160, weight: 50, status: 'Potensial', photo: 'assets/avatars/avatar_15.jpg', medical_notes: '',
      run30m: 5.0, vertical_jump: 42, vo2max: 44, sessions: 7, duration: 75,
      discipline: 8, mental: 7, leadership: 6, focus: 8, adaptability: 8, created_by: 2,
      achievements: [{ title: 'Perunggu Renang Pelajar Sumut', type: 'Perunggu Daerah', year: 2025 }]
    },
    {
      name: 'Wahyu Santoso', gender: 'Laki-laki', age: 19, sport: 'Pencak Silat', region: 'Labuhanbatu',
      height: 171, weight: 66, status: 'Aktif', photo: 'assets/avatars/avatar_16.jpg', medical_notes: '',
      run30m: 4.3, vertical_jump: 56, vo2max: 51, sessions: 6, duration: 115,
      discipline: 8, mental: 8, leadership: 7, focus: 8, adaptability: 8, created_by: 1,
      achievements: [{ title: 'Perak Silat Nasional U-21', type: 'Perak Nasional', year: 2024 }]
    },
    {
      name: 'Dewi Ayu Lestari', gender: 'Perempuan', age: 20, sport: 'Voli', region: 'Serdang Bedagai',
      height: 175, weight: 62, status: 'Elite', photo: 'assets/avatars/avatar_17.jpg', medical_notes: '',
      run30m: 4.8, vertical_jump: 58, vo2max: 52, sessions: 8, duration: 100,
      discipline: 9, mental: 9, leadership: 9, focus: 9, adaptability: 8, created_by: 2,
      achievements: [{ title: 'Emas Voli Nasional Putri', type: 'Emas Nasional', year: 2025 }]
    },
    {
      name: 'Raka Firmansyah', gender: 'Laki-laki', age: 17, sport: 'Tinju', region: 'Kota Medan',
      height: 173, weight: 65, status: 'Potensial', photo: 'assets/avatars/avatar_18.jpg', medical_notes: '',
      run30m: 4.4, vertical_jump: 54, vo2max: 50, sessions: 5, duration: 100,
      discipline: 7, mental: 8, leadership: 6, focus: 8, adaptability: 7, created_by: 3,
      achievements: [{ title: 'Perak Tinju Junior Provinsi', type: 'Perak Daerah', year: 2025 }]
    },
    {
      name: 'Aulia Rahmah', gender: 'Perempuan', age: 16, sport: 'Taekwondo', region: 'Batubara',
      height: 161, weight: 53, status: 'Aktif', photo: 'assets/avatars/avatar_19.jpg', medical_notes: '',
      run30m: 4.8, vertical_jump: 47, vo2max: 46, sessions: 6, duration: 90,
      discipline: 8, mental: 7, leadership: 7, focus: 8, adaptability: 8, created_by: 2,
      achievements: [{ title: 'Emas Taekwondo Pelajar Sumut', type: 'Emas Daerah', year: 2024 }]
    },
    {
      name: 'Bima Ardiansyah', gender: 'Laki-laki', age: 18, sport: 'Atletik', region: 'Padang Lawas',
      height: 176, weight: 68, status: 'Aktif', photo: 'assets/avatars/avatar_20.jpg', medical_notes: '',
      run30m: 4.2, vertical_jump: 61, vo2max: 56, sessions: 6, duration: 110,
      discipline: 8, mental: 8, leadership: 7, focus: 8, adaptability: 8, created_by: 1,
      achievements: [{ title: 'Emas Atletik 200m Kejurda', type: 'Emas Daerah', year: 2025 }]
    }
  ];

  const insertMany = db.transaction((athletes) => {
    for (const a of athletes) {
      const info = insertAthlete.run(a);
      for (const ach of a.achievements) {
        insertAchievement.run(info.lastInsertRowid, ach.title, ach.type, ach.year);
      }
    }
  });
  insertMany(seedAthletes);

  const insertTournament = db.prepare(
    `INSERT INTO tournaments (name, date, location, sport, level) VALUES (?,?,?,?,?)`
  );
  const tournaments = [
    ['Kejurnas Atletik U-20', '2026-08-15', 'Jakarta', 'Atletik', 'Nasional'],
    ['Sumut Open Renang', '2026-09-02', 'Medan', 'Renang', 'Regional'],
    ['Piala Gubernur Bulu Tangkis', '2026-10-10', 'Deli Serdang', 'Bulu Tangkis', 'Regional']
  ];
  tournaments.forEach((t) => insertTournament.run(...t));
}

seedIfEmpty();

module.exports = db;
