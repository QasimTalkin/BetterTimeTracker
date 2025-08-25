import { Entity, PrimaryGeneratedColumn, Column, ManyToOne, OneToMany, Unique } from 'typeorm';
import { User } from './User';
import { TimeLog } from './TimeLog';

@Entity()
@Unique(['name', 'user', 'isDeleted'])
export class Category {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column()
  name!: string;

  @ManyToOne(() => User, { nullable: true })
  user!: User | null; // null => global default category

  @Column({ type: 'boolean', default: false })
  isDeleted!: boolean;

  @OneToMany(() => TimeLog, (log) => log.category)
  timeLogs!: TimeLog[];
}
