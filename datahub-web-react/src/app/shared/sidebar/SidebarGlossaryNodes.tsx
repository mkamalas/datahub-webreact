import React from 'react'
import styled from 'styled-components/macro';
import { DataAsset, EntityType } from '../../../types.generated';
import TagTermGroup from '../tags/TagTermGroup';
import { useEntityData } from '../../entity/shared/EntityContext';
import { SidebarHeader } from '../../entity/shared/containers/profile/sidebar/SidebarHeader';

const StatusSidebar = styled.div`
    display: flex;
    flex-flow: column nowrap;
`;

const GlossaryBox = styled.div`
    display: flex;
    flex-flow: row wrap;
`;

interface Props {
    properties?: any;
}

const SidebarGlossaryNodes = ({ properties }: Props) => {
    const { glossaryTermBaseUrn, glossaryNodeName, hideTerms } = properties;
    const { entityData } = useEntityData();
    const glossaryTerms = (entityData as DataAsset)?.glossaryTerms;

    const terms = glossaryTerms?.terms
        ?.filter((term) => {
            const matchesBaseUrn = term.term.urn.includes(glossaryTermBaseUrn);
            const shouldHideTerm = hideTerms?.includes(term.term.urn);
            if (entityData?.type === EntityType.DataProduct) {
                return matchesBaseUrn && !shouldHideTerm;
            }
            return matchesBaseUrn;
        });

    return (
        <StatusSidebar>
            <SidebarHeader title={glossaryNodeName} />
            <GlossaryBox>
                <TagTermGroup showEmptyMessage readOnly editableGlossaryTerms={{ terms }} />
            </GlossaryBox>
        </StatusSidebar>
    );
};

export default SidebarGlossaryNodes;
