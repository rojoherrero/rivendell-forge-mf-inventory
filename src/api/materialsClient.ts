import { createAuthenticatedClient } from "forge_shell/api";
import type {
  components as MaterialsComponents,
  paths as MaterialsPaths,
} from "./gen/materials";

export type Material = MaterialsComponents["schemas"]["Material"];
export type MaterialListResponse =
  MaterialsComponents["schemas"]["MaterialListResponse"];
export type MaterialCategory =
  MaterialsComponents["schemas"]["MaterialCategory"];
export type MaterialUnit = MaterialsComponents["schemas"]["MaterialUnit"];
export type MaterialRarity = MaterialsComponents["schemas"]["MaterialRarity"];
export type MovementType = MaterialsComponents["schemas"]["MovementType"];
export type StockMovement = MaterialsComponents["schemas"]["StockMovement"];
export type Reservation = MaterialsComponents["schemas"]["Reservation"];
export type ReservationStatus =
  MaterialsComponents["schemas"]["ReservationStatus"];

export const materialsClient = createAuthenticatedClient<MaterialsPaths>();
