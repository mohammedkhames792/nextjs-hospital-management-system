"use client";

import { useMutation } from "@tanstack/react-query";
import { toast } from "sonner";
import { errorMessage } from "@/lib/utils";

const delay = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

interface Options<TInput, TResult> {
  action: (input: TInput) => TResult;
  success: string | ((result: TResult, input: TInput) => string);
  onDone?: (result: TResult, input: TInput) => void;
  latency?: number;
}

/**
 * Wraps a synchronous store/service operation in a TanStack Query mutation that
 * simulates network latency, then surfaces success / error toasts.
 */
export function useSimulatedAction<TInput, TResult = void>({ action, success, onDone, latency = 450 }: Options<TInput, TResult>) {
  return useMutation<TResult, Error, TInput>({
    mutationFn: async (input) => {
      await delay(latency);
      return action(input);
    },
    onSuccess: (result, input) => {
      toast.success(typeof success === "function" ? success(result, input) : success);
      onDone?.(result, input);
    },
    onError: (err) => toast.error(errorMessage(err)),
  });
}
