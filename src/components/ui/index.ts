/**
 * UI primitive library — factory design-system bundle.
 * shadcn/ui-style components wired to the project's design tokens (CSS vars).
 * Import these instead of hand-rolling Tailwind controls:
 *   import { Button, Input, Card, CardHeader, CardContent, Badge, Select, Table } from '@/components/ui';
 * They bake in the tokens, focus/disabled states, and overflow-safe containment
 * (inputs are w-full min-w-0 box-border, so they never spill a fixed-width panel).
 */
export { cn } from './cn';
export { Button, buttonVariants, type ButtonProps } from './button';
export { Input, type InputProps } from './input';
export { Textarea, type TextareaProps } from './textarea';
export { Label } from './label';
export { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from './card';
export { Badge, badgeVariants, type BadgeProps } from './badge';
export { Select, type SelectProps } from './select';
export { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from './table';
