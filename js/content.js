/*
  SEMUA ISI WEB ADA DI FILE INI. File lain tidak perlu disentuh.

  Cara edit:
  1. Ganti hanya tulisan di antara tanda ` dan `   contoh:  name: `JobSeek`,
  2. Jangan hapus tanda ` dan koma di akhir baris.
  3. Link tinggal ditempel. Kalau link dikosongkan (``), tombolnya hilang sendiri.
  4. Mau menambah satu item? Salin satu blok { ... }, tempel di bawahnya, lalu ganti isinya.
     Mau menghapus? Hapus satu blok dari { sampai },
*/
window.GARDEN = {

  /* ===== HALAMAN DEPAN ===== */
  greeting: `hi, i’m`,
  name: `dyah utami`,
  tagline: `welcome to my little waterlily garden :)`,

  /* ===== CV =====
     Taruh PDF di sebelah index.html, lalu tulis nama filenya, contoh: `cv-dyah-utami.pdf`
     Tombol "Download my CV" muncul di about me dan experience. */
  cv: ``,


  /* ===== ABOUT ME ===== */
  about: {
    lead: `I'm Dyah Utami, an Informatics student at Institut Teknologi Sepuluh Nopember (ITS) in Surabaya.`,
    text: [
      `I build web apps, mostly with PHP and CodeIgniter 4. What interests me most is software engineering: how a system is put together, and how to improve one that already exists. Away from the keyboard, I take photos.`,
      `I'm looking for an internship where I can keep building with a team.`,
    ],
  },


  /* ===== PROJECTS =====
     Dua yang pertama tampil besar, sisanya tampil kecil di bawahnya. Tinggal tukar urutannya.
     Gambar ada di folder images/projects, ukuran paling pas 960 x 540. */
  projects: [
    {
      name: `JobSeek`,
      text: `A job portal for candidates and hiring teams, made with a friend.`,
      role: `I built the employer module.`,
      made: `CodeIgniter 4`,
      image: `images/projects/jobseek.webp`,
      link: `https://jobseek.freedev.app`,
      button: `Visit JobSeek`,
    },
    {
      name: `Aneka Logistic`,
      text: `A shipping management system with parcel tracking for a Surabaya freight company.`,
      role: `A course project, not the official site.`,
      made: `PHP`,
      image: `images/projects/aneka-logistic.webp`,
      link: `https://aneka-logistic.freedev.app`,
      button: `Visit Aneka Logistic`,
    },
    {
      name: `Pondok Pesantren Rafah Putri Bogor`,
      text: `Pondok Pesantrenn Rafah Putri Bogor, Kp. Sukajadi, Ds. Mekarsari, Kec. Rancabungur, Bogor, Jawa Barat.`,
      role: `Soon to be the official site.`,
      made: `CodeIgniter 4`,
      image: `images/projects/rafah-putri.png`,
      link: `https://dyahukd.github.io/rafah/`,
      button: `Visit Pondok Pesantren Rafah Putri`,
    },
    {
      name: `Petak`,
      text: `A pixel-art sudoku garden with four levels and a new puzzle every game.`,
      role: ``,
      made: `JavaScript`,
      image: `images/projects/petak.webp`,
      link: `https://dyahukd.github.io/petak/`,
      button: `Play Petak`,
    },
    {
      name: `Iring`,
      text: `A piano in the browser. Pick a song, follow the blue keys, and the accompaniment keeps up with you.`,
      role: ``,
      made: `JavaScript`,
      image: `images/projects/iring.webp`,
      link: `https://dyahukd.github.io/piano/`,
      button: `Play Iring`,
    },
    {
      name: `Whimsdy`,
      text: `A whimsical photobooth with playful frames, coloured lighting and dot stickers.`,
      role: ``,
      made: `JavaScript`,
      image: `images/projects/whimsdy.png`,
      link: `https://dyahukd.github.io/whimsdy/`,                      // tempel link whimsdy di sini kalau sudah online. Selama kosong, tertulis "Coming soon"
      button: `Open Whimsdy`,
    },
    {
      name: `Lemora`,
      text: `A digital wardrobe that keeps your clothes in one place and helps you plan what to wear.`,
      role: `Started as a desktop app, now rebuilt for the web.`,
      made: `JavaScript`,
      image: `images/projects/lemora.png`,
      link: `https://dyahukd.github.io/lemora/`,
      button: `Open Lemora`,
    },
  ],


  /* ===== EXPERIENCE =====
     Satu organisasi bisa punya beberapa jabatan: tinggal tambah baris di dalam roles. */
  experience: [
    {
      title: `Work`,
      items: [
        {
          name: `Pondok Pesantren Rafah Putri Bogor`,
          text: `One sentence about what you did there.`,
          roles: [
            { role: `Teacher, Administration Staff, Data & Multimedia Staff`, year: `2023 to 2024` },
          ],
        },
      ],
    },
    {
      title: `Organisations`,
      items: [
        {
          name: `Schematics ITS`,
          text: `One sentence about what you did or achieved here.`,
          roles: [
            { role: `Expert Staff`, year: `2026` },
            { role: `Staff`, year: `2025` },
          ],
        },
        {
          name: `ITS Global Engagement`,
          text: `One sentence about what you did or achieved here.`,
          roles: [
            { role: `Buddy Department`, year: `2024` },
            { role: `Liaison Officer`, year: `2024` },
          ],
        },
        {
          name: `UKM Karate-Do ITS`,
          text: `One sentence about what you did or achieved here.`,
          roles: [
            { role: `Media, Information and Communication`, year: `2025` },
          ],
        },
      ],
    },
    {
      title: `Education and Training`,
      items: [
        {
          name: `Pondok Modern Darussalam Gontor`,
          text: ``,
          roles: [
            { role: `Student`, year: `2019-2023` },
          ],
        },
        {
          name: `Institut Teknologi Sepuluh Nopember`,
          text: ``,
          roles: [
            { role: `Undergraduate degree in Informatics`, year: `In progress` },
          ],
        },
      ],
    },
  ],


  /* ===== PUBLICATIONS =====
     Untuk DOI, tempel link lengkapnya, contoh: `https://doi.org/10.xxxx/xxxxx` */
  publications: [
    {
      title: `Registered works (HKI)`,
      items: [
        {
          name: `Title of your first work`,
          text: `Type of registration, registration number`,
          year: `2025`,
          link: `https://doi.org/`,
          button: `Open the DOI`,
        },
        {
          name: `Title of your second work`,
          text: `Type of registration, registration number`,
          year: `2025`,
          link: ``,
          button: `See the certificate`,
        },
      ],
    },
    /* Kalau nanti punya paper, hapus baris ini dan baris penutup komentarnya di bawah.
    {
      title: `Papers`,
      items: [
        {
          name: `Title of your paper`,
          text: `Authors, journal or conference`,
          year: `2026`,
          link: `https://doi.org/`,
          button: `Read the paper`,
        },
      ],
    },
    */
  ],


  /* ===== PHOTOGRAPHY =====
     Foto TIDAK perlu ditulis di sini. Cukup masukkan filenya ke folder:
        photos/landscape
        photos/portrait
     lalu git push. Semua foto di folder itu muncul sendiri.
     Pakai JPG, PNG atau WebP. HEIC dari iPhone harus diubah ke JPG dulu.
     Nama file jadi judul foto: pantai-malang.jpg tertulis "pantai malang".
     Nama kamera seperti IMG_1234.jpg tidak ditampilkan.
     Foto yang namanya diawali "contoh" hilang sendiri begitu ada foto lain di foldernya. */
  photography: {
    lead: `Little moments I caught with my camera.`,
  },


  /* ===== SKILLS ===== */
  skills: [
    { name: `Web development`, text: `PHP, CodeIgniter 4, HTML, CSS, JavaScript`, note: `Used in JobSeek and Aneka Logistic` },
    { name: `Improving existing code`, text: `Code analysis, refactoring, Git, GitHub`, note: `Practised on SLiMS 9 Bulian, an open source library system` },
    { name: `Cloud security`, text: `S3 policies, security groups, KMS, CloudTrail`, note: `Practised in AWS Academy labs` },
    { name: `3D and simulation`, text: `Blender, JaamSim`, note: `Used in a 3D landmark model and an assembly line simulation` },
  ],


  /* ===== SAY HI =====
     show = tulisan yang tampil, link = alamat yang dibuka. */
  hello: {
    lead: `Have an internship, a project, or a koi fact to share?`,
    links: [
      { label: `LinkedIn`,  show: `Dyah Utami`, link: `https://www.linkedin.com/dyahukd/` },
      { label: `Instagram`, show: `@dyahukd`,  link: `https://www.instagram.com/dyahukd/` },
      { label: `Blog`,      show: `My Blog`,    link: `https://dyahukd.blogspot.com/` },
      { label: `GitHub`,    show: `dyahukd`,    link: `https://github.com/dyahukd` },
    ],
  },

  /* Kotak pesan yang masuk ke emailmu: daftar di web3forms.com, lalu tempel access key-nya di sini.
     Selama kosong, kotak pesannya tidak tampil. */
  messageKey: `c88a03df-83dd-4966-88d8-c24634a4df55`,

  /* Nama repo GitHub tempat web ini disimpan. Dipakai untuk membaca isi folder photos. */
  repo: `dyahukd/dyahukd.github.io`,
};
