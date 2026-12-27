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
  tagline: `welcome to my little waterlily garden ;)`,
  /* ===== NAMA MENU =====
     Tampil di teratai halaman depan dan di menu atas. Paling pas 1 sampai 2 kata. */
  menu: {
    about: `about me`,
    projects: `projects`,
    experience: `experience`,
    publications: `publications`,
    photography: `photography`,
    skills: `skills`,
    hello: `say hi`,
  },

  /* ===== JUDUL HALAMAN =====
     Tulisan besar di sebelah teratai. Kalau dikosongkan, sama dengan nama menunya. */
  titles: {
    about: `a little about me`,
    projects: `things i've made`,
    experience: `paths i've crossed`,
    publications: `written in time`,
    photography: `through my lens`,
    skills: `what i bring`,
    hello: `find me here`,
  },
  /* ===== CV =====
     Taruh PDF di sebelah index.html, lalu tulis nama filenya, contoh: `cv-dyah-utami.pdf`
     Tombol "Download my CV" muncul di about me dan experience. */
  cv: ``,


  /* ===== ABOUT ME ===== */
  about: {
    lead: `I’m Dyah Utami, an Informatics undergraduate at Institut Teknologi Sepuluh Nopember (ITS), fluent in Indonesian, English, and اللغة العربية, with a little knowledge of 中文.`,
    text: [
      `I find myself drawn to the art of building things through code, where logic meets creativity and ideas gradually take shape. My interests revolve around software development and thoughtful interface design, with a curiosity for creating digital experiences that feel as good as they function.`,
      `Along the way, I’ve also found myself exploring Machine Learning through academic research and scientific publications, discovering new ways technology can make sense of the world around us.`,
      `There is always something new to learn, something yet to create, and somewhere new to grow.`,
      `I’m currently seeking internship opportunities in software development, web development, and machine learning. If you have a project or opportunity that aligns with my skills and interests, I’d love to hear from you!`,
    ],
  },


  /* ===== PROJECTS =====
     Dua yang pertama tampil besar, sisanya tampil kecil di bawahnya. Tinggal tukar urutannya.
     Gambar ada di folder images/projects, ukuran paling pas 960 x 540. */
  projects: [
    {
      name: `JobSeek`,
      text: `Finding the right job can be a journey of its own. JobSeek brings job seekers and employers together, with job search, application tracking, and a hiring workspace in one place.`,
      role: `A course project made with a friend.`,
      made: `CodeIgniter 4 and MySQL`,
      image: `images/projects/jobseek.webp`,
      link: `https://jobseek.freedev.app`,
      button: `Visit JobSeek`,
    },
    {
      name: `Aneka Logistic`,
      text: `Aneka Logistic Website. Connecting places through reliable deliveries, with a digital space to discover logistics services and keep track of every shipment.`,
      role: `A course project, not the official site.`,
      made: `PHP`,
      image: `images/projects/aneka-logistic.webp`,
      link: `https://aneka-logistic.freedev.app`,
      button: `Visit Aneka Logistic`,
    },
    {
      name: `Pondok Pesantren Rafah Putri Bogor`,
      text: `A website that introduces the pesantren and shares its academic calendar with parents, backed by a system for student records, tuition, and student savings.`,
      role: `Made for the boarding school in Bogor where I taught for a year.`,
      made: `CodeIgniter 4`,
      image: `images/projects/rafah-putri.png`,
      link: `https://rafahputri.site.je/`,
      button: `Visit Rafah Putri`,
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
      text: `An interactive way to learn piano. Pick a song, follow the blue keys, and the accompaniment keeps up with you.`,
      role: ``,
      made: `JavaScript`,
      image: `images/projects/iring.webp`,
      link: `https://dyahukd.github.io/piano/`,
      button: `Play Iring`,
    },
    {
      name: `Whimsdy`,
      text: `Some moments deserve more than an ordinary snapshot. Whimsdy brings a dreamy touch to photo-taking with playful frames, colored lighting, and dot stickers. Every photo stays on your device.`,
      role: ``,
      made: `JavaScript`,
      image: `images/projects/whimsdy.png`,
      link: `https://dyahukd.github.io/whimsdy/`,                      // tempel link whimsdy di sini kalau sudah online. Selama kosong, tertulis "Coming soon"
      button: `Open Whimsdy`,
    },
    {
      name: `Lemora`,
      text: `A digital wardrobe that keeps your clothes in one place, helps you put outfits together, and plans what to wear for the week.`,
      role: `A course project made with a friend.`,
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
          text: `Taught for a year while supporting the school’s academic, data, and multimedia work.`,
          roles: [
            { role: `Teacher, Administration Staff, Data & Multimedia Staff`, year: `2023 to 2024` },
          ],
        },
      ],
    },
    {
      title: `Organizations`,
      items: [
        {
          name: `Schematics ITS`,
          text: `Started in data management, then returned as expert staff to bring that experience into a new role within the team.`,
          roles: [
            { role: `Expert Staff`, year: `2026` },
            { role: `Staff`, year: `2025` },
          ],
        },
        {
          name: `UKM Karate-Do ITS`,
          text: `Shared the organization’s activities and stories through creative content.`,
          roles: [
            { role: `Media, Information and Communication`, year: `2025 to 2026` },
          ],
        },
        {
          name: `ITS Global Engagement`,
          text: `Welcomed international exchange students and accompanied guests on the ITS City Tour, learning a little of what it means to connect people across cultures.`,
          roles: [
            { role: `Buddy Department`, year: `2025` },
            { role: `Liaison Officer City Tour Fall 2025`, year: `2025` },
          ],
        },
      ],
    },
    {
      title: `Education`,
      items: [
        {
          name: `Institut Teknologi Sepuluh Nopember`,
          text: ``,
          roles: [
            { role: `Undergraduate degree in Informatics`, year: `2024 to present` },
          ],
        },
        {
          name: `Islamic Teacher Training College`,
          text: `also known as Pondok Modern Darussalam Gontor`,
          roles: [
            { role: `Student`, year: `2019 to 2023` },
          ],
        },
      ],
    },
  ],


  /* ===== PUBLICATIONS =====
     Untuk DOI, tempel link lengkapnya, contoh: `https://doi.org/10.xxxx/xxxxx` */

  publications: [
    {
      title: `Papers`,
      items: [
        {
          name: `YOLOv11-Based Detection and Classification of Motorcycle Riders with and without Helmets`,
          text: `Nurul Hidayat, Dyah Utami Kesuma Dewi, Sarma Elvita Malona Sianturi, and Alvida Mustika Rukmi. Proceedings of the International Conference on Smart Informatics (ICOSIN), vol. 1.`,
          year: `2026`,
          link: `https://doi.org/10.26418/icosin.2026.13`,
          button: `Read the paper`,
        },
      ],
    },
    {
      title: `Registered copyrights (HKI)`,
      items: [
        {
          name: `YOLOv11-Based Detection and Classification of Motorcycle Riders With and Without Helmets`,
          text: `Scientific research, registration no. EC002026238116`,
          year: `2026`,
          link: ``,
          button: `See the certificate`,
        },
        {
          name: `Cryptocurrency Price Prediction Using Informer Model`,
          text: `Poster, registration no. EC002025195806`,
          year: `2025`,
          link: ``,
          button: `See the certificate`,
        },
      ],
    },
  ],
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
    { name: `Web Development`, text: `HTML · CSS · Bootstrap · Laravel · CodeIgniter 4 · Node.js · Three.js · REST API` },
    { name: `Programming Languages`, text: `JavaScript · PHP · Java · Python · C · C++ · C#` },
    { name: `Machine Learning & Data`, text: `Computer Vision · YOLOv11 · Roboflow · Pandas · NumPy · WEKA · Jupyter Notebook · Google Colab · Kaggle` },
    { name: `Databases`, text: `MySQL · MariaDB · PostgreSQL · phpMyAdmin · HeidiSQL` },
    { name: `Design & Modeling`, text: `Figma · Canva · Blender · Unity · draw.io · StarUML · JaamSim` },
    { name: `Development Tools`, text: `Git · GitHub · VS Code · Appwrite · FileZilla` },
    { name: `Networking & Systems`, text: `Ubuntu · VMware · GNS3 · Wireshark` },
    { name: `Languages`, text: `Indonesian · English · Arabic · basic Mandarin` },
  ],


  /* ===== SAY HI =====
     show = tulisan yang tampil, link = alamat yang dibuka. */
  hello: {
    lead: `Have an internship, a project, or a koi fact to share?`,
    links: [
      { label: `LinkedIn`,  show: `Dyah Utami`, link: `https://www.linkedin.com/in/dyahukd/` },
      { label: `GitHub`,    show: `dyahukd`,    link: `https://github.com/dyahukd` },
      { label: `Blog`,      show: `dyahukd.blogspot.com`,    link: `https://dyahukd.blogspot.com/` },
      { label: `Instagram`, show: `@dyahukd`,  link: `https://www.instagram.com/dyahukd/` },
    ],
  },

  /* Kotak pesan yang masuk ke emailmu: daftar di web3forms.com, lalu tempel access key-nya di sini.
     Selama kosong, kotak pesannya tidak tampil. */
  messageKey: `c88a03df-83dd-4966-88d8-c24634a4df55`,

  /* Nama repo GitHub tempat web ini disimpan. Dipakai untuk membaca isi folder photos. */
  repo: `dyahukd/dyahukd.github.io`,
};
