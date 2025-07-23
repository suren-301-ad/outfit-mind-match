import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import Navigation from "./components/Navigation";
import Index from "./pages/Index";
import MyWardrobe from "./pages/MyWardrobe";
import AddClothingItem from "./pages/AddClothingItem";
import Stores from "./pages/Stores";
import Feed from "./pages/Feed";
import Suggestions from "./pages/Suggestions";
import AIStyleAssistant from "./pages/AIStyleAssistant";
import Analytics from "./pages/Analytics";
import Settings from "./pages/Settings";
import NotFound from "./pages/NotFound";

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <BrowserRouter>
        <div className="min-h-screen bg-background">
          <Navigation />
          <Routes>
            <Route path="/" element={<Index />} />
            <Route path="/wardrobe" element={<MyWardrobe />} />
            <Route path="/wardrobe/add" element={<AddClothingItem />} />
            <Route path="/stores" element={<Stores />} />
            <Route path="/feed" element={<Feed />} />
            <Route path="/suggestions" element={<Suggestions />} />
            <Route path="/ai-stylist" element={<AIStyleAssistant />} />
            <Route path="/analytics" element={<Analytics />} />
            <Route path="/settings" element={<Settings />} />
            {/* ADD ALL CUSTOM ROUTES ABOVE THE CATCH-ALL "*" ROUTE */}
            <Route path="*" element={<NotFound />} />
          </Routes>
        </div>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
