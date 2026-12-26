import { Column, Row, mutableStateOf, remember } from "compose-typescript";
import { Button, Colors, Text } from "compose-typescript/ui";
import { PriceTag } from "../price-tag.ts";

export interface Product {
  name: string;
  price: number;
}

export const ProductPage = ({ product }: { product: Product }) => {
  const amount = remember(() => mutableStateOf(1));
  Column(() => {
    Text(product.name, { as: "h1", color: Colors.primaryText });
    PriceTag({ amount: product.price * amount.value });
    Row(() => {
      Button({ onClick: () => amount.value++ }, () => Text("One more"));
      Text(`${amount.value} in the cart`);
    });
  });
};
export default ProductPage;
