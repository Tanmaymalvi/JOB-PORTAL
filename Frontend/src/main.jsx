import React from "react";
import ReactDOM from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import { Provider } from "react-redux";
import App from "./App";
import { store } from "./redux/store";
import "./assets/styles/global.css";
import { testSupabaseConnection } from "./lib/supabase.js";

// Test Supabase connection
testSupabaseConnection().then((result) => {
  if (result.success) {
    console.log(`[Supabase] ${result.message}`);
  } else {
    console.warn(`[Supabase Status] ${result.message}`);
  }
});


ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <Provider store={store}>
      <BrowserRouter>
        <App />
      </BrowserRouter>
    </Provider>
  </React.StrictMode>,
);
