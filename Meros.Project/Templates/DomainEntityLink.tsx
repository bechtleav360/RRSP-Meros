import * as React from 'react'
import { Lite, Entity, liteKey, getToString } from '@framework/Signum.Entities';
import { Navigator } from '@framework/Navigator';
import * as AppContext from "@framework/AppContext"
import { ProjectEntity } from '../Meros.Project';
import { ProgramEntity } from '../Program/Meros.Project.Program';
import { PortfolioEntity } from '../Portfolio/Meros.Project.Portfolio';

interface DomainEntityLinkProps {
  lite: Lite<Entity>;
  className?: string;
  title?: string;
  children?: React.ReactNode;
}

export default function DomainEntityLink(p: DomainEntityLinkProps): React.ReactElement {
  const { lite, className, title, children } = p;
  const route = `/defaultDashboard/${liteKey(lite)}`;
  const settings = Navigator.getSettings(lite.EntityType);
  
  const handleMouseDown = (e: React.MouseEvent<HTMLAnchorElement>) => {
    e.stopPropagation();
  };

  const handleClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
    e.preventDefault();
    e.stopPropagation();
    AppContext.navigate(route);
  };

  return (
    <a 
      href={route}
      onMouseDown={handleMouseDown}
      onClick={handleClick}
      data-entity={liteKey(lite)}
      className={className ?? (settings?.allowWrapEntityLink ? undefined : "try-no-wrap")}
      title={title ?? getToString(lite)}
    >
      {children ?? Navigator.renderLite(lite)}
    </a>
  );
}

export function isDomainEntity(lite: Lite<Entity>): boolean {
  return ProjectEntity.isLite(lite) || 
         ProgramEntity.isLite(lite) || 
         PortfolioEntity.isLite(lite);
}
