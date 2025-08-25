import { Entity, PrimaryGeneratedColumn, Column, ManyToOne, CreateDateColumn, UpdateDateColumn } from 'typeorm';
import { User } from './User';
import { Category } from './Category';

export type TimeLogStatus = 'running' | 'paused' | 'stopped';

@Entity()
export class TimeLog {
  @PrimaryGeneratedColumn()
  id!: number;

  @ManyToOne(() => User, (user) => user.timeLogs)
  user!: User;

  @ManyToOne(() => Category, (cat) => cat.timeLogs)
  category!: Category;

  @Column({ type: 'datetime', nullable: true })
  startTime!: Date | null;

  @Column({ type: 'datetime', nullable: true })
  endTime!: Date | null;

  @Column({ type: 'varchar', length: 500, nullable: true })
  description!: string | null;

  @Column({ type: 'varchar', length: 10, default: 'running' })
  status!: TimeLogStatus;

  @Column({ type: 'int', default: 0 })
  accumulatedSeconds!: number; // accumulated time while not stopped

  @Column({ type: 'datetime', nullable: true })
  lastResumedAt!: Date | null; // for pause/resume calculations

  @CreateDateColumn()
  createdAt!: Date;

  @UpdateDateColumn()
  updatedAt!: Date;
}
