/**
 * Frontend Template
 * Copyright 2024 Ralph Wiedemeier, Frame Factory GmbH
 *
 * License: MIT
 */

import "./styles.scss";

import { createRoot } from "react-dom/client";

import { Application } from "./components/Application.jsx";

////////////////////////////////////////////////////////////////////////////////

createRoot(document.getElementById("main")).render(
    <Application/>
);
