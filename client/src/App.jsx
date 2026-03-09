/* Material UI & Styling */

import { createTheme, ThemeProvider } from "@mui/material";

// Replace yourColor with a color from https://mui.com/material-ui/customization/color/#playground
//import { yourColor } from "@mui/material/colors";

import "./App.css";

const theme = createTheme({
  palette: {
    primary: {
      main: "#2e7d32",
    },
  },
});

/* Components */

import Header from "./components/Header";
import Socket from "./components/Socket";

/* App Component */

function App() {
  return (
    <ThemeProvider theme={theme}>
      <Header title="App Name - Your Name" />
      <Socket />
    </ThemeProvider>
  );
}

export default App;
