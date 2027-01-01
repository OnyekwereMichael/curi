/** Draws the certificate and saves it as a picture, so nothing extra has to be installed. */
export function downloadCertificate(name: string, best: number, date: string) {
  const canvas = document.createElement('canvas');
  canvas.width = 1600;
  canvas.height = 1100;
  const c = canvas.getContext('2d');
  if (!c) return;

  c.fillStyle = '#FBF8F2';
  c.fillRect(0, 0, 1600, 1100);
  c.strokeStyle = '#C63D22';
  c.lineWidth = 12;
  c.strokeRect(50, 50, 1500, 1000);
  c.textAlign = 'center';

  const line = (text: string, y: number, font: string, colour = '#1D2A39') => {
    c.font = font;
    c.fillStyle = colour;
    c.fillText(text, 800, y, 1350);
  };
  line('Curi', 200, 'bold 64px sans-serif', '#C63D22');
  line('Certificate of Completion', 330, 'bold 72px serif');
  line('This certifies that', 450, '36px sans-serif', '#5B6573');
  line(name, 570, 'bold 84px serif');
  line('completed the Curi JAMB Use of English practice track', 690, '40px sans-serif');
  line(`Best timed paper: ${best}%`, 770, '40px sans-serif');
  line(date, 900, '32px sans-serif', '#5B6573');
  line('A Curi practice certificate. Not an official JAMB result.', 990, '28px sans-serif', '#5B6573');

  const link = document.createElement('a');
  link.download = 'curi-jamb-certificate.png';
  link.href = canvas.toDataURL('image/png');
  link.click();
}
