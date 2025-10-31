import { EditOutlined } from '@ant-design/icons';
import { Button } from 'antd';
import React, { useEffect } from 'react';

import { useEntityData, useRouteToTab } from '@app/entity/shared/EntityContext';
import DescriptionSection from '@app/entity/shared/containers/profile/sidebar/AboutSection/DescriptionSection';
import EmptyContentSection from '@app/entity/shared/containers/profile/sidebar/AboutSection/EmptyContentSection';
import LinksSection from '@app/entity/shared/containers/profile/sidebar/AboutSection/LinksSection';
import SourceRefSection from '@app/entity/shared/containers/profile/sidebar/AboutSection/SourceRefSection';
import { SidebarHeader } from '@app/entity/shared/containers/profile/sidebar/SidebarHeader';
import { useGetAuthenticatedUser } from '../../../../../../useGetAuthenticatedUser';

interface Properties {
    hideLinksButton?: boolean;
}

interface Props {
    properties?: Properties;
    readOnly?: boolean;
}

export const SidebarAboutSection = ({ properties, readOnly }: Props) => {
    const hideLinksButton = properties?.hideLinksButton;
    const { entityData , entityType} = useEntityData(); // Optum customized line
    const routeToTab = useRouteToTab();

    const originalDescription = entityData?.properties?.description;
    const editedDescription = entityData?.editableProperties?.description;
    const description = editedDescription || originalDescription || '';
    const links = entityData?.institutionalMemory?.elements || [];

    const user = useGetAuthenticatedUser();
    const canEditDoc = entityData?.privileges?.canEditDoc || false;


    const isAdmin = user?.platformPrivileges.manageIngestion;
    const canEdit =
        canEditDoc ||
        isAdmin ||
        entityData?.privileges?.canManageChildren ||
        entityData?.privileges?.canManageEntity;

        // Optum Customized code starts
        const anyEntityData = entityData as any;
        const fieldPredictedDescription = anyEntityData?.autoProposedDescription || "";
        const [isAISuggestedDesc, setisAISuggestedDesc] = React.useState(false);
        const [updatedDesc, setUpdatedDesc] = React.useState(description);

        useEffect(() => {
                if (entityType === 'DATASET' && description === "" && fieldPredictedDescription !== "" && fieldPredictedDescription !== description) {
                    setUpdatedDesc(fieldPredictedDescription);
                    setisAISuggestedDesc(true);
                }
                else {
                    setisAISuggestedDesc(false);
                    setUpdatedDesc(description);
                }
            }, [entityType, description, fieldPredictedDescription]);
        const hasContent = !!description || !!updatedDesc || links.length > 0;
        //Optum Customized code ends

    return (
        <div>
            <SidebarHeader
                title="About"
                actions={
                    hasContent &&
                    canEdit &&
                    !readOnly && (
                        <Button
                            onClick={() => routeToTab({ tabName: 'Documentation', tabParams: { editing: true } })}
                            type="text"
                            shape="circle"
                        >
                            <EditOutlined />
                        </Button>
                    )
                }
            />
            {(description || updatedDesc) && <DescriptionSection description= {description || updatedDesc} isAISuggestedDesc={isAISuggestedDesc} /> }{/* Optum customized line */}
            {!hasContent && <EmptyContentSection hideLinksButton={hideLinksButton} readOnly={readOnly || !canEdit} />}
            {hasContent && <LinksSection hideLinksButton={hideLinksButton} readOnly={readOnly || !canEdit} />}
            <SourceRefSection />
        </div>
    );
};

export default SidebarAboutSection;