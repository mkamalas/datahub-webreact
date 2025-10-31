import React from 'react';
import { Image, Row, Typography } from 'antd';
import styled from 'styled-components';
import DataAssetLogo from '../../../../images/dataAsset.svg';
import { DataAsset } from '../../../../types.generated';
import { renderPADUStatusIcon } from '../../../dataforge/shared';
import useEntityRegistry from '../../../useEntityRegistry';
import { IconStyleType } from '../../Entity';
import { useEntityData } from '../../shared/EntityContext';
import { getPlatformName } from '../../shared/utils';

const LogoIcon = styled.span`
    display: flex;
    gap: 4px;
    margin-right: 8px;
`;

const PreviewImage = styled(Image)`
    max-height: 17px;
    width: auto;
    object-fit: contain;
    background-color: transparent;
`;

const PlatformContentWrapper = styled.div`
    display: flex;
    align-items: center;
    margin: 0 8px 6px 0;
    flex-wrap: nowrap;
    flex: 1;
    font-family: "Enterprise Sans VF";
    font-style: normal;
    font-weight: 900;
`;

const PlatformText = styled(Typography.Text)`
    font-size: 12px;
    line-height: 20px;
    color: rgba(0, 0, 0, 0.85);
    white-space: nowrap;
    padding-left: 6px;
    font-family: "Enterprise Sans VF";
    font-style: normal;
    font-weight: 900;
`;

const PlatformDivider = styled.div`
    display: inline-block;
    padding-left: 8px;
    margin-right: 8px;
    border-right: 1px solid #d9d9d9;
    height: 18px;
    vertical-align: text-top;
`;

const DataAssetPlatformContent = ({ dataAsset }: { dataAsset: DataAsset }) => {
    const PADUTerm =
        dataAsset?.glossaryTerms?.terms?.find(
            (term) =>
                term.term?.urn.includes('urn:li:glossaryTerm:padurating')  && !term.term?.urn?.toLowerCase()?.includes('pending') && term.metadataWriterAudit?.locked === true,
        )?.term?.properties?.name || '';
    return (
        <div>
            <PlatformContentWrapper>
                <PreviewImage src={DataAssetLogo} alt="Data Asset" preview={false} />
                <PlatformText>Data Asset</PlatformText>
                <PlatformDivider />
                {PlatformContentContainer()}
                <PlatformDivider />
                <Row>
                    <img src={renderPADUStatusIcon(PADUTerm)} alt={PADUTerm} />
                    <PlatformText>{PADUTerm}</PlatformText>
                </Row>
            </PlatformContentWrapper>
        </div>
    );
};

export default DataAssetPlatformContent;

const PlatformContentContainer = () => {
    const { entityType, entityData } = useEntityData();
    const entityRegistry = useEntityRegistry();

    const dataPlatformInstances = (entityData as DataAsset)?.properties?.dataPlatformInstances;
    const allDataPlatforms = dataPlatformInstances
        ?.reduce((acc, dataPlatformInstance) => {
            if (!acc.flatMap((value) => value?.platform?.name).includes(dataPlatformInstance?.platform?.name)) {
                acc.push(dataPlatformInstance);
            }
            return acc;
        }, [] as any[])
        ?.map((dataPlatformInstance) => {
            const platformName = getPlatformName(dataPlatformInstance);
            const platformLogoUrl = dataPlatformInstance?.platform?.properties?.logoUrl;
            const entityLogoComponent = entityRegistry.getIcon(entityType, 12, IconStyleType.ACCENT);
            return (
                <>
                    {platformName && (
                        <LogoIcon>
                            {!platformLogoUrl && entityLogoComponent}
                            {!!platformLogoUrl && (
                                <PreviewImage preview={false} src={platformLogoUrl} alt={platformName} />
                            )}
                            <PlatformText>{platformName}</PlatformText>
                        </LogoIcon>
                    )}
                </>
            );
        });
    return <>{allDataPlatforms}</>;
};
