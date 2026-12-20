/* COIN DROP: the five loads and fifteen pieces.
   Swap photos by replacing the files at these paths; no code changes needed.
   crew:  assets/crew/NN.webp   16:9 (1344x756 or larger), overhead, crew centred
   rack:  assets/rack/<id>.webp (+ -2, -3)  ~3:4 transparent cut-out,
          hanger hook top at x 50%, y 2% (the pendulum pivot) */

const LOADS = [
  { no: '01', cycle: 'Cold Wash', line: 'Washed denim, rinsed cold and worn in from the first day.', timer: '38:00', crew: 'assets/crew/01.webp', pieces: ['01a', '01b', '01c'] },
  { no: '02', cycle: 'Heavy Duty', line: 'Canvas workwear with pockets for everything you carry.', timer: '52:00', crew: 'assets/crew/02.webp', pieces: ['02a', '02b', '02c'] },
  { no: '03', cycle: 'Delicates', line: 'Mohair, satin and chunky knits. Low spin, no rush.', timer: '29:00', crew: 'assets/crew/03.webp', pieces: ['03a', '03b', '03c'] },
  { no: '04', cycle: 'Tumble Dry', line: 'Gloss puffers and fleece for the walk home at 3 am.', timer: '44:00', crew: 'assets/crew/04.webp', pieces: ['04a', '04b', '04c'] },
  { no: '05', cycle: 'Permanent Press', line: 'Boxy tailoring with a crease that stays where you put it.', timer: '46:00', crew: 'assets/crew/05.webp', pieces: ['05a', '05b', '05c'] }
];

const PIECES = {
  '01a': { name: 'Faded Trucker Jacket', price: 168, colours: [
    { name: 'Light stone wash', hex: '#a9b8c6', src: 'assets/rack/01a.webp' },
    { name: 'Black rinse', hex: '#2b2b2e', src: 'assets/rack/01a-2.webp' },
    { name: 'Ecru', hex: '#e2dac8', src: 'assets/rack/01a-3.webp' } ] },
  '01b': { name: 'Indigo Denim Overshirt', price: 124, colours: [
    { name: 'Indigo', hex: '#2f3f5f', src: 'assets/rack/01b.webp' } ] },
  '01c': { name: 'Wide Stone-Wash Jeans', price: 138, colours: [
    { name: 'Stone wash', hex: '#8fa3b5', src: 'assets/rack/01c.webp' } ] },

  '02a': { name: 'Canvas Chore Jacket', price: 186, colours: [
    { name: 'Tan', hex: '#b08a5a', src: 'assets/rack/02a.webp' },
    { name: 'Navy', hex: '#27304a', src: 'assets/rack/02a-2.webp' },
    { name: 'Olive', hex: '#6b6a45', src: 'assets/rack/02a-3.webp' } ] },
  '02b': { name: 'Utility Vest', price: 132, colours: [
    { name: 'Olive', hex: '#66673f', src: 'assets/rack/02b.webp' } ] },
  '02c': { name: 'Rust Work Shirt', price: 88, colours: [
    { name: 'Rust', hex: '#a5532f', src: 'assets/rack/02c.webp' } ] },

  '03a': { name: 'Mohair Cardigan', price: 214, colours: [
    { name: 'Cream', hex: '#ece4d2', src: 'assets/rack/03a.webp' },
    { name: 'Black', hex: '#232224', src: 'assets/rack/03a-2.webp' },
    { name: 'Sage', hex: '#a3ad8e', src: 'assets/rack/03a-3.webp' } ] },
  '03b': { name: 'Lilac Satin Shirt', price: 118, colours: [
    { name: 'Lilac', hex: '#c4b2d6', src: 'assets/rack/03b.webp' } ] },
  '03c': { name: 'Chunky Knit Sweater', price: 148, colours: [
    { name: 'Powder blue', hex: '#b7c9de', src: 'assets/rack/03c.webp' } ] },

  '04a': { name: 'Gloss Puffer Jacket', price: 288, colours: [
    { name: 'Black', hex: '#222224', src: 'assets/rack/04a.webp' },
    { name: 'Silver', hex: '#bfc3c7', src: 'assets/rack/04a-2.webp' },
    { name: 'Cherry red', hex: '#9e1d2a', src: 'assets/rack/04a-3.webp' } ] },
  '04b': { name: 'Fleece Half-Zip', price: 96, colours: [
    { name: 'Teal', hex: '#2f7a78', src: 'assets/rack/04b.webp' } ] },
  '04c': { name: 'Puffer Vest', price: 148, colours: [
    { name: 'Mustard', hex: '#c99a2e', src: 'assets/rack/04c.webp' } ] },

  '05a': { name: 'Boxy Blazer', price: 320, colours: [
    { name: 'Black', hex: '#232325', src: 'assets/rack/05a.webp' },
    { name: 'Navy', hex: '#26304a', src: 'assets/rack/05a-2.webp' },
    { name: 'Camel', hex: '#b48a5c', src: 'assets/rack/05a-3.webp' } ] },
  '05b': { name: 'Double-Breasted Jacket', price: 296, colours: [
    { name: 'Light grey', hex: '#b9bab8', src: 'assets/rack/05b.webp' } ] },
  '05c': { name: 'Chocolate Boxy Blazer', price: 280, colours: [
    { name: 'Chocolate', hex: '#5a3e2e', src: 'assets/rack/05c.webp' } ] }
};
