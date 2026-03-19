import * as React from 'react'
import { Link } from 'react-router-dom';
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

export default function DomainEntityLink(p: DomainEntityLinkProps): React.ReactElement | string {
  const { lite, className, title, children } = p;
  const route = `/defaultDashboard/${liteKey(lite)}`;
  const settings = Navigator.getSettings(lite.EntityType);
  const isViewable = Navigator.isViewable(lite);
  const handleClick = (event: React.MouseEvent<HTMLAnchorElement>) => {
    event.stopPropagation();
    event.preventDefault();

    const button = (event as any).button;
    if (button == 2)
      return;

    if (event.ctrlKey || button == 1) {
      window.open(AppContext.toAbsoluteUrl(route));
      return;
    }

    AppContext.navigate(route);
  };

  return (
    isViewable ?
      <Link
        to={route}
        onClick={handleClick}
        data-entity={liteKey(lite)}
        className={className ?? (settings?.allowWrapEntityLink ? undefined : "try-no-wrap")}
        title={title ?? getToString(lite)}
      >
        {children ?? Navigator.renderLite(lite)}
      </Link> : Navigator.renderLite(lite)
  );
}

export function isDomainEntity(lite: Lite<Entity>): boolean {
  return ProjectEntity.isLite(lite) || 
         ProgramEntity.isLite(lite) || 
         PortfolioEntity.isLite(lite);
}
