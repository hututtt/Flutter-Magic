import { Switch, Route, Router as WouterRouter } from "wouter";
import { Toaster } from "@/components/ui/toaster";
import { Navbar } from "@/components/Navbar";
import Home from "@/pages/Home";
import History from "@/pages/History";
import Settings from "@/pages/Settings";
import Share from "@/pages/Share";
import Batch from "@/pages/Batch";

function Router() {
  return (
    <Switch>
      <Route path="/" component={Home} />
      <Route path="/batch" component={Batch} />
      <Route path="/history" component={History} />
      <Route path="/settings" component={Settings} />
      <Route path="/share/:id" component={Share} />
      <Route>
        <div className="flex h-[80vh] items-center justify-center">
          <div className="text-center">
            <h1 className="text-4xl font-bold mb-4">404</h1>
            <p className="text-muted-foreground">页面不存在</p>
          </div>
        </div>
      </Route>
    </Switch>
  );
}

function App() {
  return (
    <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
      <div className="min-h-screen bg-background text-foreground dark">
        <Navbar />
        <Router />
      </div>
      <Toaster />
    </WouterRouter>
  );
}

export default App;
