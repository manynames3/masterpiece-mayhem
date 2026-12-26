/** Everything that differs from one painting to the next. Coordinates are canvas pixels (W x H). */
import { dab, type Pt, type Stroke } from './paint';
import { WORDS } from './text';

export interface Painting {
  id: keyof typeof WORDS;
  words: (typeof WORDS)[keyof typeof WORDS];
  face: Pt[];
  skin: [string, string];
  /** usual height of the eyes and mouth, for guessing which strokes are which */
  eyes: number; mouth: number;
  /** how the paint step leans in: scale, then shift in percent */
  zoom: [number, number, number];
  /** the opening demo wipe */
  demo: Pt[];
  /** if the secret is in one spot, the lamp has to find it: x, y, radius */
  spot?: [number, number, number];
  /** top of the newspaper photo */
  photo: number;
  /** where ACHOO! pops up, in percent from the top, clear of the face */
  yell: number;
  /** Pip's own attempt: for players who can't or don't want to draw */
  pip: Stroke[];
}

const pearl: Painting = {
  id: 'pearl', words: WORDS.pearl, skin: ['#f3d9c2', '#dcb698'], eyes: 460, mouth: 625, zoom: [1.86, 2.5, 5], photo: 215, yell: 5,
  face: [[329, 348], [315, 415], [309, 503], [326, 592], [355, 670], [415, 711], [474, 700], [548, 659], [614, 600], [646, 548], [562, 452], [511, 400], [444, 355], [385, 336]],
  demo: [[300, 420], [560, 480], [330, 500]],
  pip: [
    { color: 'skin', size: 96, pts: [[362, 400], [366, 500], [390, 610], [430, 660]] },
    { color: 'skin', size: 96, pts: [[430, 400], [450, 520], [480, 650]] },
    { color: 'skin', size: 96, pts: [[500, 450], [540, 540], [545, 610]] },
    { color: 'skin', size: 80, pts: [[560, 500], [600, 550], [580, 590]] },
    dab('red', 552, 560, 52), dab('white', 378, 452, 74), dab('white', 508, 476, 56), dab('brown', 392, 444, 32), dab('blue', 498, 486, 26), dab('black', 394, 442, 15), dab('black', 497, 487, 12),
    { color: 'black', size: 11, pts: [[328, 448], [344, 406], [382, 394], [420, 412], [430, 442]] },
    { color: 'black', size: 10, pts: [[470, 470], [492, 438], [526, 436], [552, 464]] },
    { color: 'brown', size: 22, pts: [[334, 384], [372, 354], [416, 368]] },
    { color: 'brown', size: 17, pts: [[474, 414], [512, 420], [552, 410]] },
    { color: 'brown', size: 13, pts: [[446, 470], [450, 520], [452, 556], [424, 568], [402, 560]] },
    { color: 'red', size: 44, pts: [[368, 604], [398, 640], [446, 652], [496, 632], [522, 602]] },
    { color: 'white', size: 19, pts: [[382, 608], [408, 630], [446, 638], [488, 622], [508, 604]] },
    { color: 'red', size: 5, pts: [[414, 622], [416, 642]] }, { color: 'red', size: 5, pts: [[446, 626], [447, 650]] }, { color: 'red', size: 5, pts: [[476, 616], [480, 638]] },
  ],
};

const mona: Painting = {
  id: 'mona', words: WORDS.mona, skin: ['#f3d79a', '#d3a563'], eyes: 345, mouth: 465, zoom: [2.1, 2.4, 18], photo: 90, yell: 54, spot: [464, 325, 210],
  face: [[452, 204], [396, 226], [363, 290], [359, 372], [380, 458], [424, 520], [474, 546], [528, 526], [572, 464], [590, 384], [586, 296], [544, 226]],
  demo: [[340, 320], [580, 350], [360, 380]],
  pip: [
    { color: 'yellow', size: 84, pts: [[404, 270], [404, 380], [430, 470]] },
    { color: 'yellow', size: 84, pts: [[470, 254], [474, 380], [476, 500]] },
    { color: 'yellow', size: 84, pts: [[540, 270], [546, 380], [524, 460]] },
    dab('skin', 398, 422, 44), dab('skin', 556, 418, 44), dab('white', 420, 338, 58), dab('white', 524, 332, 72), dab('blue', 430, 342, 25), dab('brown', 514, 338, 31), dab('black', 432, 343, 12), dab('black', 513, 339, 15),
    { color: 'brown', size: 21, pts: [[374, 284], [416, 264], [468, 284], [520, 256], [576, 282]] },
    { color: 'brown', size: 12, pts: [[468, 350], [462, 392], [452, 412], [474, 420], [492, 410]] },
    { color: 'red', size: 40, pts: [[416, 470], [446, 456], [480, 460], [520, 452], [540, 466], [508, 488], [470, 494], [434, 486], [418, 472]] },
    { color: 'black', size: 14, pts: [[428, 471], [470, 476], [526, 466]] },
    { color: 'white', size: 14, pts: [[462, 474], [463, 484]] },
  ],
};

export const PAINTINGS = [pearl, mona];
