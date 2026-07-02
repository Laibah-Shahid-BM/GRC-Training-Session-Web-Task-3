export type Priority = 'Low' | 'Medium' | 'High';

export interface Task {
  id: number;
  title: string;
  description: string | null;
  completed: boolean;
  priority: Priority;
  dueDate: string | null;
  createdAt: string;
}

export interface TaskInput {
  title: string;
  description: string | null;
  completed: boolean;
  priority: Priority;
  dueDate: string | null;
}
