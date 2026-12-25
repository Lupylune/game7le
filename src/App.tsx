import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import Layout from './components/Layout';
import Home from './pages/Home';
import RunPage from './pages/RunPage';
import Classement from './pages/Classement';
import CommentJouer from './pages/CommentJouer';
import Archives from './pages/Archives';
import Parametres from './pages/Parametres';
import Profil from './pages/Profil';
import Statistiques from './pages/Statistiques';
import Vestiaire from './pages/Vestiaire';
import Illimite from './pages/Illimite';
import Revoir from './pages/Revoir';
import Salon, { SalonAccueil } from './pages/Salon';
import { EntrainementListe, EntrainementJeu } from './pages/Entrainement';

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<Layout />}>
          <Route path="/" element={<Home />} />
          <Route path="/jouer" element={<RunPage />} />
          <Route path="/jouer/:date" element={<RunPage />} />
          {/* key : ne jamais recycler l'état d'un run quotidien en cours */}
          <Route path="/defi" element={<RunPage key="defi" defi />} />
          <Route path="/classement" element={<Classement />} />
          <Route path="/comment-jouer" element={<CommentJouer />} />
          {/* ancienne page, encore liée depuis la connexion Google */}
          <Route path="/a-propos" element={<Navigate to="/parametres#donnees" replace />} />
          <Route path="/archives" element={<Archives />} />
          <Route path="/entrainement" element={<EntrainementListe />} />
          <Route path="/entrainement/:id" element={<EntrainementJeu />} />
          <Route path="/parametres" element={<Parametres />} />
          <Route path="/profil" element={<Profil />} />
          <Route path="/joueur/:pseudo" element={<Profil />} />
          <Route path="/vestiaire" element={<Vestiaire />} />
          <Route path="/statistiques" element={<Statistiques />} />
          <Route path="/illimite" element={<Illimite />} />
          <Route path="/salon" element={<SalonAccueil />} />
          <Route path="/salon/:code" element={<Salon />} />
          <Route path="/revoir/:date" element={<Revoir />} />
          <Route path="*" element={<Home />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}
