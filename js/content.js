// Everything the visitor reads lives here. Edit this file to change the text.
window.GARDEN = {
  // true: show dashed boxes where something is still missing. Set to false before sharing the site.
  showDrafts: false,

  cv: '',                 // put the PDF beside index.html and write its name, for example 'cv-dyah-utami.pdf'
  messageKey: '',         // access key from web3forms.com, so messages arrive in your inbox

  pages: [
    { id: 'about', label: 'about me', flower: 'pink', cv: true,
      lead: "I'm Dyah Utami, an Informatics student at Institut Teknologi Sepuluh Nopember (ITS) in Surabaya.",
      text: [
        'I build web apps, mostly with PHP and CodeIgniter 4. What interests me most is software engineering: how a system is put together, and how to improve one that already exists. Away from the keyboard, I take photos.',
        "I'm looking for an internship where I can keep building with a team."
      ] },

    { id: 'projects', label: 'projects', flower: 'white',
      projects: [
        { name: 'JobSeek', image: 'pond/jobseek.webp', url: 'https://jobseek.freedev.app', link: 'Visit JobSeek',
          text: 'A job portal for candidates and hiring teams, made with a friend.', role: 'I built the employer module.', made: 'CodeIgniter 4' },
        { name: 'Aneka Logistic', image: 'pond/aneka.webp', url: 'https://aneka-logistic.freedev.app', link: 'Visit Aneka Logistic',
          text: 'A shipping management system with parcel tracking for a Surabaya freight company.', role: 'A course project, not the official site.', made: 'PHP' },
        { name: 'SLiMS 9 Bulian', url: 'https://github.com/dyahukd/slims9_bulian/tree/fp-reengineering-dyah', link: 'See the code',
          text: 'Reengineering an open source library system: circulation, membership, and a new look for the public catalogue.', made: 'PHP' },
        { name: 'ShopEase', text: 'An online store, made as a course project.', made: 'CodeIgniter 4' },
        { name: 'Tugu Synchro ITS', url: 'https://github.com/windyy-alt/FinalProjectGK', link: 'See the code',
          text: 'A 3D model of an ITS landmark by a team of three. I modelled the tiered base and the street props.', made: 'Blender' }
      ] },

    { id: 'experience', label: 'experience', flower: 'lilac', cv: true,
      sections: [
        { title: 'Work', rows: [
          { name: 'School', text: 'One year of work at a school', note: '2023 to 2024', draft: 'Tambahkan: nama sekolah, posisimu, dan 1 atau 2 hal yang kamu kerjakan' } ] },
        { title: 'Organisations', rows: [], draft: 'Tambahkan: nama organisasi atau kepanitiaan, jabatan, tahun, dan apa hasilnya' },
        { title: 'Education and training', rows: [
          { name: 'Informatics, ITS', text: 'Undergraduate degree at Institut Teknologi Sepuluh Nopember, Surabaya', note: 'In progress' },
          { name: 'AWS Academy', text: 'Cloud Security Foundations, with hands-on labs in access control, encryption and monitoring', note: '2026' } ] }
      ] },

    // A row can carry a link: { name: 'Title', text: 'Copyright registration no. ...', note: '2025', url: 'https://doi.org/...', link: 'Open the DOI' }
    { id: 'publications', label: 'publications', flower: 'white',
      sections: [
        { title: 'Intellectual property', rows: [], draft: ['HKI 1, yang ada DOI-nya: judul karya, jenis HKI, nomor pencatatan, tahun, link DOI', 'HKI 2: judul karya, jenis HKI, nomor pencatatan, tahun'] },
        { title: 'Papers', rows: [], draft: 'Kalau ada paper: judul, penulis, jurnal atau konferensi, tahun, link. Kalau belum ada, bagian ini otomatis hilang' }
      ] },

    // Put pictures in the photos folder, then list them: { src: 'photos/one.jpg', title: 'Morning market', note: 'Surabaya, 2026' }
    { id: 'photography', label: 'photography', flower: 'pink',
      photos: [] },

    { id: 'skills', label: 'skills', flower: 'lilac',
      sections: [ { rows: [
        { name: 'Web development', text: 'PHP, CodeIgniter 4, HTML, CSS, JavaScript', note: 'Used in JobSeek, Aneka Logistic and ShopEase' },
        { name: 'Improving existing code', text: 'Code analysis, refactoring, Git, GitHub', note: 'Used in SLiMS 9 Bulian' },
        { name: 'Cloud security', text: 'S3 policies, security groups, KMS, CloudTrail', note: 'Practised in AWS Academy labs' },
        { name: '3D and simulation', text: 'Blender, JaamSim', note: 'Used in Tugu Synchro ITS and an assembly line simulation' } ] } ] },

    { id: 'hello', label: 'say hi', flower: 'white', message: true,
      lead: 'Have an internship, a project, or a koi fact to share?',
      links: [
        { label: 'GitHub', show: 'dyahukd', url: 'https://github.com/dyahukd' },
        { label: 'LinkedIn', show: '', url: '', draft: 'link LinkedIn' },
        { label: 'Email', show: '', url: '', draft: 'alamat email' }
      ] }
  ]
};
