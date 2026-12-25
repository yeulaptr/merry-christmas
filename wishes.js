'use strict';
/* =========================================================
   Kho ảnh kỷ niệm & lời chúc / thả thính Giáng Sinh 💝
   Exposes: window.GIFT_WISHES
   ========================================================= */
(function () {
  const photos = [
    { id: 1, src: 'photos/photo1.jpg', pos: '52% 45%' },
    { id: 2, src: 'photos/photo2.jpg', pos: '52% 6%' },
    { id: 3, src: 'photos/photo3.jpg', pos: '50% 35%' },
    { id: 4, src: 'photos/photo4.jpg', pos: '50% 22%' },
    { id: 5, src: 'photos/photo5.jpg', pos: '54% 22%' },
    { id: 6, src: 'photos/photo6.jpg', pos: '46% 45%' },
    { id: 7, src: 'photos/photo7.jpg', pos: '50% 8%' },
    { id: 8, src: 'photos/photo8.jpg', pos: '50% 38%' }
  ];

  const quotes = [
    {
      id: 1,
      type: 'wish',
      tag: '🎄 Lời chúc Giáng Sinh',
      text: 'Giáng Sinh an lành nhé cô gái nhỏ của anh. Mong mọi điều dịu dàng nhất sẽ luôn ôm lấy em, như cách anh thương em mỗi ngày.'
    },
    {
      id: 2,
      type: 'flirt',
      tag: '💝 Thả thính mùa đông',
      text: 'Người ta đợi ông già Noel tặng quà, còn anh thì chẳng cần nữa. Vì món quà xinh xắn nhất mùa đông của anh đang mỉm cười đọc dòng này rồi.'
    },
    {
      id: 3,
      type: 'wish',
      tag: '🎄 Lời chúc Giáng Sinh',
      text: 'Chúc em yêu một mùa Noel thật ấm và ngập tràn niềm vui. Ngoài kia gió lạnh thế nào, chỉ cần thấy em cười là lòng anh bình yên rồi.'
    },
    {
      id: 4,
      type: 'flirt',
      tag: '💝 Thả thính mùa đông',
      text: 'Đêm Noel gió lạnh thế này, áo dày mấy chắc cũng chưa đủ đâu. Hay là em cho anh mượn bàn tay, để anh ủ ấm suốt mùa đông nhé?'
    },
    {
      id: 5,
      type: 'wish',
      tag: '🎄 Lời chúc Giáng Sinh',
      text: 'Noel này anh chẳng ước gì xa xôi, chỉ mong em luôn bình yên và rạng rỡ. Mọi mỏi mệt cứ để anh gánh bớt, em chỉ cần hạnh phúc thôi.'
    },
    {
      id: 6,
      type: 'flirt',
      tag: '💝 Thả thính mùa đông',
      text: 'Cây thông cần đèn mới lung linh, còn mùa đông của anh chỉ cần có em thôi. Nhìn em lúc nào cũng đáng yêu thế này, bảo sao anh cứ thương mãi.'
    },
    {
      id: 7,
      type: 'wish',
      tag: '🎄 Lời chúc Giáng Sinh',
      text: 'Mùa đông năm nay đặc biệt hơn hẳn vì trong tim anh có em. Chúc công chúa nhỏ của anh một đêm Giáng Sinh thật ngọt ngào và trọn vẹn yêu thương.'
    },
    {
      id: 8,
      type: 'flirt',
      tag: '💝 Thả thính mùa đông',
      text: 'Phố xá Noel đèn hoa rực rỡ thật đấy, nhưng trong mắt anh lúc này vẫn chẳng có gì lung linh bằng gương mặt đáng yêu của em.'
    },
    {
      id: 9,
      type: 'wish',
      tag: '🎄 Lời chúc Giáng Sinh',
      text: 'Giáng Sinh về rồi, chúc người anh thương luôn giữ được nét đáng yêu ấy nhé. Cảm ơn em đã đến và làm những ngày đông của anh trở nên thật ấm.'
    },
    {
      id: 10,
      type: 'flirt',
      tag: '💝 Thả thính mùa đông',
      text: 'Gió mùa đông có lạnh đến mấy anh cũng chẳng ngại chút nào. Anh chỉ sợ thiếu giọng nói của em với thiếu ánh mắt dịu dàng này mỗi ngày thôi.'
    },
    {
      id: 11,
      type: 'wish',
      tag: '🎄 Lời chúc Giáng Sinh',
      text: 'Chúc em đêm Giáng Sinh thật dịu êm và ngập tràn hạnh phúc. Mong không chỉ mùa lễ này mà nhiều mùa đông sau nữa, mình vẫn luôn bên nhau.'
    },
    {
      id: 12,
      type: 'flirt',
      tag: '💝 Thả thính mùa đông',
      text: 'Nếu mỗi lần nhớ em là một bông tuyết rơi, chắc đêm nay cả bầu trời đã trắng xóa rồi. Noel này cho anh thương em nhiều hơn nữa nhé.'
    },
    {
      id: 13,
      type: 'wish',
      tag: '🎄 Lời chúc Giáng Sinh',
      text: 'Gửi một cái ôm thật chặt đến em trong đêm Noel se lạnh. Chúc cô gái của anh luôn được yêu chiều, an nhiên và rạng rỡ mỗi ngày.'
    },
    {
      id: 14,
      type: 'flirt',
      tag: '💝 Thả thính mùa đông',
      text: 'Anh chẳng viết điều ước gửi ông già Noel đâu, anh gửi thẳng cho em thôi. Vì điều ước duy nhất của anh là được ở bên em thật lâu.'
    },
    {
      id: 15,
      type: 'wish',
      tag: '🎄 Lời chúc Giáng Sinh',
      text: 'Merry Christmas nhé người yêu dấu của anh. Mong mỗi sớm mai thức dậy em đều thấy yêu đời, và luôn nhớ rằng có một người thương em nhiều hơn hôm qua.'
    },
    {
      id: 16,
      type: 'flirt',
      tag: '💝 Thả thính mùa đông',
      text: 'Người ta mê Giáng Sinh vì kẹo ngọt và đèn hoa, còn anh thích mùa này vì có thêm cớ để nói rằng anh thương em nhiều biết bao.'
    }
  ];

  function randomInt(max) {
    if (max <= 1) return 0;
    const cryptoObj = typeof window !== 'undefined' && (window.crypto || window.msCrypto);
    if (cryptoObj && typeof cryptoObj.getRandomValues === 'function') {
      const range = 0x100000000;
      const limit = range - (range % max);
      const buf = new Uint32Array(1);
      let val;
      do {
        cryptoObj.getRandomValues(buf);
        val = buf[0];
      } while (val >= limit);
      return val % max;
    }
    return Math.floor(Math.random() * max);
  }

  function shuffleCopy(items) {
    const deck = items.slice();
    for (let i = deck.length - 1; i > 0; i--) {
      const j = randomInt(i + 1);
      const tmp = deck[i];
      deck[i] = deck[j];
      deck[j] = tmp;
    }
    return deck;
  }

  function createShuffleDealer(items) {
    let deck = [];
    let index = 0;
    let lastId = null;

    function refill() {
      deck = shuffleCopy(items);
      index = 0;
      if (deck.length > 1 && lastId !== null && deck[0].id === lastId) {
        const swapIdx = 1 + randomInt(deck.length - 1);
        const tmp = deck[0];
        deck[0] = deck[swapIdx];
        deck[swapIdx] = tmp;
      }
    }

    return function drawNext() {
      if (index >= deck.length) {
        refill();
      }
      const picked = deck[index++];
      lastId = picked.id;
      return Object.assign({}, picked);
    };
  }

  const drawPhoto = createShuffleDealer(photos);
  const drawQuote = createShuffleDealer(quotes);

  function nextSurprise() {
    return {
      photo: drawPhoto(),
      quote: drawQuote()
    };
  }

  const preloadedImages = [];
  let preloadPromise = null;

  function preloadAll() {
    if (preloadPromise) return preloadPromise;
    if (typeof Image === 'undefined') {
      preloadPromise = Promise.resolve([]);
      return preloadPromise;
    }
    const tasks = photos.map(item => new Promise(resolve => {
      const img = new Image();
      img.decoding = 'async';
      let settled = false;
      const done = () => {
        if (settled) return;
        settled = true;
        resolve(img);
      };
      img.onload = () => {
        if (typeof img.decode === 'function') {
          img.decode().catch(() => {}).then(done);
        } else {
          done();
        }
      };
      img.onerror = done;
      img.src = item.src;
      if (typeof img.decode === 'function') {
        img.decode().then(done).catch(() => {});
      }
      preloadedImages.push(img);
    }));
    preloadPromise = Promise.all(tasks);
    return preloadPromise;
  }

  window.GIFT_WISHES = {
    photos,
    quotes,
    nextSurprise,
    preloadAll
  };
})();
