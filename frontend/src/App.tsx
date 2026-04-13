import { BrowserRouter, Routes, Route } from 'react-router-dom';
import Layout from './components/Layout';
import CompetitionsPage from './pages/CompetitionsPage';
import CompetitionFormPage from './pages/CompetitionFormPage';
import EntriesPage from './pages/EntriesPage';
import WinnersPage from './pages/WinnersPage';

const App = () => (
  <BrowserRouter>
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<CompetitionsPage />} />
        <Route path="competitions/new" element={<CompetitionFormPage />} />
        <Route path="competitions/:id/edit" element={<CompetitionFormPage />} />
        <Route path="entries" element={<EntriesPage />} />
        <Route path="winners" element={<WinnersPage />} />
      </Route>
    </Routes>
  </BrowserRouter>
);

export default App;
