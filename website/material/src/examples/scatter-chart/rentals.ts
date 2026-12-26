import { ScatterChart } from "compose-typescript/material/charts";

const flat = (street: string, size: number, rent: number) =>
  ({ street, size, rent });
const CENTER = [
  flat("Mill lane 3", 34, 720), flat("Church square 1", 48, 960),
  flat("Mill lane 9", 61, 1180), flat("Harbour 12", 75, 1390),
  flat("Harbour 14", 92, 1580),
];
const EDGE = [
  flat("Hill road 40", 41, 520), flat("Hill road 7", 58, 690),
  flat("Field way 2", 70, 760), flat("Field way 8", 88, 940),
  flat("Forest end 1", 104, 1020),
];

const Rentals = () => {
  ScatterChart({
    title: "Size and rent of flats",
    series: [
      { name: "Center", data: CENTER }, { name: "Edge of town", data: EDGE },
    ],
    x: (row) => row.size, y: (row) => row.rent, label: (row) => row.street,
    xAxis: { title: "Square meters" }, yAxis: { title: "Rent per month" },
  });
};
export default Rentals;
