import { Component, EventEmitter, Input, Output, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';

import { Priority, Task, TaskInput } from '../models/task.model';

interface TaskFormModel {
  title: string;
  description: string;
  priority: Priority;
  dueDate: string;
}

function emptyForm(): TaskFormModel {
  return { title: '', description: '', priority: 'Medium', dueDate: '' };
}

function toTaskInput(form: TaskFormModel, completed: boolean): TaskInput {
  return {
    title: form.title.trim(),
    description: form.description.trim() || null,
    completed,
    priority: form.priority,
    dueDate: form.dueDate || null,
  };
}

@Component({
  selector: 'app-task-item',
  imports: [FormsModule, DatePipe],
  templateUrl: './task-item.html',
  styleUrl: './task-item.scss',
  host: {
    '[class.completed]': 'task.completed',
  },
})
export class TaskItem {
  @Input({ required: true }) task!: Task;
  @Input() priorities: Priority[] = ['Low', 'Medium', 'High'];

  @Output() toggle = new EventEmitter<Task>();
  @Output() remove = new EventEmitter<Task>();
  @Output() save = new EventEmitter<{ task: Task; input: TaskInput }>();
  @Output() view = new EventEmitter<Task>();

  protected readonly editing = signal(false);
  protected editForm: TaskFormModel = emptyForm();

  startEdit(): void {
    this.editForm = {
      title: this.task.title,
      description: this.task.description ?? '',
      priority: this.task.priority,
      dueDate: this.task.dueDate ? this.task.dueDate.slice(0, 10) : '',
    };
    this.editing.set(true);
  }

  cancelEdit(): void {
    this.editing.set(false);
  }

  saveEdit(): void {
    if (!this.editForm.title.trim()) {
      return;
    }

    this.save.emit({
      task: this.task,
      input: toTaskInput(this.editForm, this.task.completed),
    });
    this.editing.set(false);
  }

  onToggle(): void {
    this.toggle.emit(this.task);
  }

  onDelete(): void {
    this.remove.emit(this.task);
  }

  onView(): void {
    this.view.emit(this.task);
  }
}
