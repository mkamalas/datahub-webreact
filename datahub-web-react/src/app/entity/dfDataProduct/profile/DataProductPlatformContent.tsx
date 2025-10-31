import React from 'react';
import { Image, Row, Typography } from 'antd';
import styled from 'styled-components';
import DataProductLogo from '../../../../images/dataProduct.svg';
import { DataProduct } from '../../../../types.generated';
import VisibilityOff from '../../../../images/VisibilityOffRed.svg';
import VisibilityOn from '../../../../images/VisibilityOn.svg';
import { useEntityData } from '../../shared/EntityContext';
import useEntityRegistry from '../../../useEntityRegistry';
import { getPlatformName } from '../../shared/utils';
import { renderPADUStatusIcon } from '../../../dataforge/shared';
import { IconStyleType } from '../../Entity';
import { capitalizeFirstLetter } from '../../../shared/textUtil';
import {CertificationText, renderCertification} from "@app/dataforge/shared/certificationUtils";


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
`;

const PlatformText = styled(Typography.Text)`
    font-size: 12px;
    line-height: 20px;
    font-weight: 500;
    color:#000000D9;
    white-space: nowrap;
    padding-left: 6px;
`;

const PlatformDivider = styled.div`
    display: inline-block;
    padding-left: 8px;
    margin-right: 8px;
    border-right: 1px solid #d9d9d9;
    height: 18px;
    vertical-align: text-top;
`;

const DataProductPlatformContent = ({ dataProduct }: { dataProduct: DataProduct }) => {
    const productAccessFlag = dataProduct?.properties?.productAccess || '';
    const PADUTerm =
    dataProduct?.glossaryTerms?.terms?.find(
            (term) =>
                term.term?.urn.includes('urn:li:glossaryTerm:padurating')  && !term.term?.urn?.toLowerCase()?.includes('pending') && term.metadataWriterAudit?.locked === true,
        )?.term?.properties?.name || '';
    return (
        <div>
            <PlatformContentWrapper>
                <PreviewImage src={DataProductLogo} alt="Data Product" preview={false} />
                <PlatformText>Data Product</PlatformText>
                <PlatformDivider />
                {PlatformContentContainer()}
                <PlatformDivider />
                <Row>
                    <img
                        src={productAccessFlag === "PRIVATE" ? VisibilityOff : VisibilityOn}
                        alt={productAccessFlag === "PRIVATE"  ? 'visibilty off' : 'visibility on'}
                    />
                    <PlatformText>{capitalizeFirstLetter(dataProduct?.properties?.productAccess)}</PlatformText>
                    <PlatformDivider />
                    {PADUTerm && (
                        <>
                            <img src={renderPADUStatusIcon(PADUTerm)} alt={PADUTerm} />
                            <PlatformText>{PADUTerm}</PlatformText>
                            <PlatformDivider />
                        </>
                    )}
                </Row>
                <CertificationText>{renderCertification(dataProduct?.certificationScore?.scoreCards?.at(0)?.qualityScore || '')}</CertificationText>
            </PlatformContentWrapper>
        </div>
    );
};

export default DataProductPlatformContent;
const PlatformContentContainer = () => {
    const { entityType, entityData } = useEntityData();
    const entityRegistry = useEntityRegistry();

    const dataPlatformInstances = (entityData as DataProduct)?.modalities?.modalities?.map((modality) => modality?.platformInstance);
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
