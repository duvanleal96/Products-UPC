export interface Product {
  id: number;
  upcCode: string;
  upcDescription: string | null;
  categoryCode: string;
  subCategoryCode: string;
  dateAdded: string;
  updatedDate: string;
  addedBy: string;
  modifiedBy: string;
}

// Lo que envía el formulario: la auditoría y el token los asigna el servidor (D2, S6).
export interface ProductInput {
  upcCode: string;
  upcDescription?: string;
  categoryCode: string;
  subCategoryCode: string;
}

export interface ProductFilterValue {
  text: string;
  category: string;
}
