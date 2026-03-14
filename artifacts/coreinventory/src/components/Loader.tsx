import { Spinner } from "@/components/ui/spinner";
import { motion } from "framer-motion";

export function FullPageLoader() {
  return (
    <motion.div 
      initial={{ opacity: 0 }} 
      animate={{ opacity: 1 }} 
      className="flex flex-col items-center justify-center min-h-[60vh] w-full"
    >
      <Spinner size="lg" className="text-primary mb-4" />
      <p className="text-muted-foreground font-medium animate-pulse">Loading data...</p>
    </motion.div>
  );
}

export function ComponentLoader() {
  return (
    <div className="flex justify-center items-center p-8 w-full">
      <Spinner size="md" className="text-primary" />
    </div>
  );
}
