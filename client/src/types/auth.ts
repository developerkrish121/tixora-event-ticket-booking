export interface User {
  id: string;
  name: string;
  email: string;
  role: "user" | "admin";
}

export interface ApiErrorBody {
  success: false;
  message: string;
  errors?: Array<{ field: string; message: string }>;
}
