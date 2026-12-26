import {
  Arrangement, Column, ErrorBoundary, Row, mutableStateOf, remember,
} from "compose-typescript";
import { Button, Text } from "compose-typescript/ui";

const Weather = (city: string) => {
  if (city === "Atlantis") throw new Error("No weather station there");
  Text(`Sunny in ${city}`);
};

const ErrorBoundaryExample = () => {
  const city = remember(() => mutableStateOf("Jakarta"));
  Column({ verticalArrangement: Arrangement.spacedBy(12) }, () => {
    Row({ horizontalArrangement: Arrangement.spacedBy(8) }, () => {
      for (const name of ["Jakarta", "Atlantis"]) {
        Button({ onClick: () => (city.value = name) }, () => Text(name));
      }
    });
    ErrorBoundary({
      fallback: (error) => Text(`Not available: ${(error as Error).message}`),
      resetKeys: [city.value],
    }, () => Weather(city.value));
  });
};

export default ErrorBoundaryExample;
