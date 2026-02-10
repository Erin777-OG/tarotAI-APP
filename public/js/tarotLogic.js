function drawTarot(count) {
  const shuffled = [...tarotDeck].sort(() => Math.random() - 0.5);

  return shuffled.slice(0, count).map(card => ({
    id: card.id,
    name: card.name,
    image: card.image,
    orientation: Math.random() > 0.5 ? "正位置" : "逆位置"
  }));
}
