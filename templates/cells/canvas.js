// Canvas — Low-level, high-performance
{
  const canvas = document.createElement("canvas");
  canvas.width = 500;
  canvas.height = 180;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#f3f3f3";
  ctx.fillRect(0, 0, 500, 180);
  for (let i = 0; i < 80; i++) {
    ctx.fillStyle = `hsl(${(i * 9) % 360} 60% 55%)`;
    ctx.beginPath();
    ctx.arc(10 + (i * 47) % 480, 10 + (i * 31) % 160, 4, 0, 2 * Math.PI);
    ctx.fill();
  }
  display(canvas);
}
