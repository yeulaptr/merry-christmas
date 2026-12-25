'use strict';
/* =========================================================
   Kho ảnh kỷ niệm & 16 câu thả thính tình yêu ngọt ngào 💝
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
      text: 'Người ta đợi ông già Noel tặng quà, còn anh thì chẳng cần nữa. Vì món quà xinh xắn nhất mùa đông của anh đang mỉm cười đọc dòng này rồi.'
    },
    {
      id: 2,
      text: 'Đêm Noel gió lạnh thế này, áo dày mấy chắc cũng chưa đủ đâu. Hay là em cho anh mượn bàn tay, để anh ủ ấm suốt mùa đông nhé?'
    },
    {
      id: 3,
      text: 'Cây thông cần đèn mới lung linh, còn mùa đông của anh chỉ cần có em thôi. Nhìn em lúc nào cũng đáng yêu thế này, bảo sao anh cứ thương mãi.'
    },
    {
      id: 4,
      text: 'Phố xá Noel đèn hoa rực rỡ thật đấy, nhưng trong mắt anh lúc này vẫn chẳng có gì lung linh bằng gương mặt đáng yêu của em.'
    },
    {
      id: 5,
      text: 'Gió mùa đông có lạnh đến mấy anh cũng chẳng ngại chút nào. Anh chỉ sợ thiếu giọng nói của em với thiếu ánh mắt dịu dàng này mỗi ngày thôi.'
    },
    {
      id: 6,
      text: 'Nếu mỗi lần nhớ em là một bông tuyết rơi, chắc đêm nay cả bầu trời đã trắng xóa rồi. Noel này cho anh thương em nhiều hơn nữa nhé.'
    },
    {
      id: 7,
      text: 'Anh chẳng viết điều ước gửi ông già Noel đâu, anh gửi thẳng cho em thôi. Vì điều ước duy nhất của anh là được ở bên em thật lâu.'
    },
    {
      id: 8,
      text: 'Người ta mê Giáng Sinh vì kẹo ngọt và đèn hoa, còn anh thích mùa này vì có thêm cớ để nói rằng anh thương em nhiều biết bao.'
    },
    {
      id: 9,
      text: 'Em có biết vì sao đêm nay tuyết rơi chậm thế không? Vì tuyết cũng muốn nán lại ngắm thêm một chút nét dễ thương này của em đấy.'
    },
    {
      id: 10,
      text: 'Ngoài trời có thể xuống mười độ, nhưng tim anh cứ thấy em là ấm bừng lên ngay. Em có siêu năng lực sưởi ấm mùa đông hay sao thế?'
    },
    {
      id: 11,
      text: 'Người ta bảo sao băng chỉ lướt qua trong chớp mắt, còn em thì rơi thẳng vào tim anh rồi ở lì trong đấy chẳng chịu ra nữa.'
    },
    {
      id: 12,
      text: 'Anh vốn không tin vào phép màu đâu, cho đến khi gặp em. Từ hôm đó trở đi, chỉ cần em cười một cái là cả ngày của anh sáng bừng.'
    },
    {
      id: 13,
      text: 'Em đứng gần cây thông quá là cây thông mất hết hào quang đấy nhé. Đèn LED có đổi bao nhiêu màu cũng chẳng rực rỡ bằng nụ cười của em.'
    },
    {
      id: 14,
      text: 'Hộp quà nào dưới gốc cây cũng có giới hạn, chỉ có nỗi nhớ anh dành cho em là mở mãi chẳng thấy đáy thôi cô gái nhỏ ạ.'
    },
    {
      id: 15,
      text: 'Nếu được chọn làm ông già Noel một đêm, anh chẳng đi phát quà đâu. Anh chỉ lái xe tuần lộc qua đón em đi ăn món em thích nhất thôi.'
    },
    {
      id: 16,
      text: 'Anh không giỏi làm thơ cũng chẳng khéo nói lời hoa mỹ, nhưng riêng chuyện thương em thì anh tự tin là mình làm giỏi nhất trên đời.'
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
