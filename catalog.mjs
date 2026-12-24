export const pie = false,
  brand = "EasyShoes",
  prefix = "ES",
  stages = [
    "Received",
    "Packed",
    "Shipped",
    "Delivered",
    "Return requested",
    "Returned",
  ];
export const products = `Motion 01|Cream|MS
Court 02|Red|WC
Derby 03|Brown|MF
Street 04|Mint|WC
Rush 05|Red|MC
Studio 06|Black|WC
Bloom|Lilac|WC
Pace|Blue|MS
Summit|Tan|MS
Baseline|White|WC
Pier|Tan|MF
Orbit|Silver|WS
Deck|Black|MC
Halo|Cream|WC
Ridge|Olive|MS
Marina|Navy|MC
Oxford|Burgundy|MF
Tower|White|WC
Skip|Pink|KS
Splash|Yellow|KC
Dash|Blue|KC
Pop|Red|KC
Scout|Purple|KS
Play|Teal|KC
Drift|Black|KC
Sunny|Cream|KC
Bolt|Orange|KS
Cloud|Silver|WS
Chelsea|Tan|MF
Petal|Pink|WF
Sprint|Black|MS
Coast|Navy|WC
Daylight|Yellow|WC
Trek|Teal|WS
Club|Gray|MF
Relay|Coral|WS`
  .split("\n")
  .map((line, i) => {
    const [name, color, [g, c]] = line.split("|");
    return {
      id: i + 1,
      name,
      color,
      group: { K: "Kids", M: "Men", W: "Women" }[g],
      category: { S: "Sport", F: "Formal", C: "Casual" }[c],
      detail:
        color + " · " + { K: "Youth US", M: "Men’s US", W: "Women’s US" }[g],
      options: Array.from({ length: 7 }, (_, j) =>
        String(j + (g === "K" ? 1 : 6)),
      ),
      sheet: [2, 4, 5, 6][Math.floor(i / 9)],
      tile: i % 9,
      price:
        [
          98, 112, 125, 89, 105, 158, 85, 99, 135, 80, 125, 110, 79, 85, 135,
          95, 150, 105, 45, 38, 48, 39, 60, 45, 35, 42, 49, 125, 155, 99, 110,
          85, 72, 119, 129, 92,
        ][i] * 100,
    };
  });
export const times = () => [],
  baseToppings = () => [];
